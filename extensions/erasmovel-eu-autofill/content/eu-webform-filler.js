/* ErasMoveL — EU Erasmus+ Webform (af-ui-forms-2027-ka1-r1 / Angular + eUI) Autofill Engine v1.1.0
 * Calibrated directly against live authenticated KA122-ADU-204D7314 DOM structure.
 *
 * SAFETY:
 * - Never reads EU Login credentials/cookies.
 * - Never clicks Submit Application, Delete Application, Withdraw or Cancel Application.
 * - Leaves Annexes (Declaration on Honour PDF upload) manual for the user.
 * - Never checks the affirmative "IS established in Russia" sanctions box.
 * - Supports strict READ-ONLY dryRun mode for live selector verification.
 */
(() => {
  const FORBIDDEN_BUTTON_RE =
    /submit\s*application|delete\s*application|withdraw|cancel\s*application|delete\s*objective|delete\s*activity|delete\s*applicant|delete\s*mobility\s*flow/i;

  const KA1_ORDERED_SECTIONS = [
    "context",
    "participating-organisations",
    "background",
    "project-objectives",
    "activities",
    "budget",
    "quality-standards",
    "follow-up",
    "project-summary",
    "application-conditions",
  ];

  const SECTION_LABEL_MATCHERS = {
    context: [/\bcontext\b/i],
    "participating-organisations": [/participating\s*organisations?/i],
    background: [/\bbackground\b/i],
    "project-objectives": [/project\s*objectives?/i, /\brelevance\b/i],
    activities: [/\bactivities\b/i, /work\s*packages?/i],
    budget: [/\bbudget\b/i],
    "quality-standards": [/quality\s*standards?/i, /partnership.*cooperation/i],
    "follow-up": [/follow[\s-]*up/i, /\bimpact\b/i],
    "project-summary": [/project\s*summary/i],
    "application-conditions": [/application\s*conditions?/i, /checklist/i],
    annexes: [/\bannexes\b/i],
  };

  const ACTIVITY_TYPE_LABELS_EN = {
    job_shadowing: "Job-shadowing",
    courses_training: "Courses and training",
    teaching_assignments: "Teaching or training assignments",
    group_mobility_learners: "Group mobility of adult learners",
    individual_mobility_learners: "Short-term learning mobility of adult learners",
    invited_experts: "Invited experts",
    hosting_teachers_in_training: "Hosting teachers and educators in training",
  };

  const COUNTRY_NAME_BY_ISO2 = {
    AT: "Austria",
    BE: "Belgium",
    BG: "Bulgaria",
    HR: "Croatia",
    CY: "Cyprus",
    CZ: "Czechia",
    DK: "Denmark",
    EE: "Estonia",
    FI: "Finland",
    FR: "France",
    DE: "Germany",
    GR: "Greece",
    HU: "Hungary",
    IE: "Ireland",
    IT: "Italy",
    LV: "Latvia",
    LT: "Lithuania",
    LU: "Luxembourg",
    MT: "Malta",
    NL: "Netherlands",
    PL: "Poland",
    PT: "Portugal",
    RO: "Romania",
    SK: "Slovakia",
    SI: "Slovenia",
    ES: "Spain",
    SE: "Sweden",
    TR: "Türkiye",
    NO: "Norway",
    IS: "Iceland",
    LI: "Liechtenstein",
    MK: "North Macedonia",
    RS: "Serbia",
  };

  let stopRequested = false;
  let running = false;

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function normalizeText(str) {
    return String(str || "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function smartTruncate(str, maxLen) {
    const s = String(str ?? "");
    if (!maxLen || maxLen <= 0 || s.length <= maxLen) return s;
    const cut = s.slice(0, maxLen);
    const lastSpace = cut.lastIndexOf(" ");
    if (lastSpace > Math.floor(maxLen * 0.6)) {
      return cut.slice(0, lastSpace).trimEnd();
    }
    return cut;
  }

  function isoToEuDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || "").trim());
    if (!m) return String(iso || "");
    return `${m[3]}/${m[2]}/${m[1]}`;
  }

  function safeClick(el, dryRun = false) {
    if (!el || dryRun) return false;
    const text = normalizeText(
      `${el.textContent || ""} ${el.getAttribute?.("aria-label") || ""} ${el.getAttribute?.("title") || ""}`
    );
    if (FORBIDDEN_BUTTON_RE.test(text)) {
      console.warn("[ErasMoveL] Safety guard blocked forbidden click:", text);
      return false;
    }
    if (el.disabled || el.getAttribute?.("aria-disabled") === "true") {
      return false;
    }
    if (typeof el.click === "function") {
      el.click();
      return true;
    }
    return false;
  }

  function dispatchAngularEvents(el) {
    const win = el.ownerDocument?.defaultView || globalThis;
    const EventCtor = win.Event || Event;
    for (const type of ["input", "change", "blur"]) {
      try {
        el.dispatchEvent(new EventCtor(type, { bubbles: true, cancelable: true }));
      } catch {
        // ignore in minimal harnesses
      }
    }
  }

  function setNativeValue(el, rawValue, dryRun = false) {
    if (!el || rawValue === undefined || rawValue === null) return false;
    if (el.readOnly || el.getAttribute?.("readonly") !== null) return false;
    if (el.disabled || el.getAttribute?.("disabled") !== null) return false;
    if (dryRun) return true;

    const maxLenAttr = Number(el.getAttribute?.("maxlength") || el.maxLength || 0);
    const value = smartTruncate(String(rawValue), maxLenAttr > 0 ? maxLenAttr : 0);

    const win = el.ownerDocument?.defaultView || globalThis;
    const tag = String(el.tagName || "").toUpperCase();
    const proto =
      tag === "TEXTAREA"
        ? win.HTMLTextAreaElement?.prototype
        : win.HTMLInputElement?.prototype;
    const desc = proto ? Object.getOwnPropertyDescriptor(proto, "value") : null;
    if (desc && typeof desc.set === "function") {
      desc.set.call(el, value);
    } else {
      el.value = value;
    }
    dispatchAngularEvents(el);
    return true;
  }

  function setCheckbox(el, desiredBool, dryRun = false) {
    if (!el || el.disabled) return false;
    if (dryRun) return true;
    const target = Boolean(desiredBool);
    if (Boolean(el.checked) !== target) {
      if (typeof el.click === "function") {
        el.click();
      }
      if (Boolean(el.checked) !== target) {
        el.checked = target;
      }
      dispatchAngularEvents(el);
    }
    return true;
  }

  /**
   * Live eUI/Angular-aware label resolver:
   * 1. label[for="<id>"] (explicitly skipping id="undefined")
   * 2. closest("label")
   * 3. sibling <tr> > <th> (for af-lib-card-table Objective cards & Activities)
   * 4. nearest af-lib-* wrapper's label / eui-label
   * 5. parent walk fallback
   */
  function getLabelTextForControl(el, doc) {
    const parts = [];
    const aria = el.getAttribute?.("aria-label");
    if (aria && !/^select an option$|^input field without value$/i.test(aria.trim())) {
      parts.push(aria);
    }
    const ph = el.getAttribute?.("placeholder");
    if (ph && !/^please complete/i.test(ph.trim())) parts.push(ph);
    const fcn = el.getAttribute?.("formcontrolname");
    if (fcn) parts.push(fcn);
    const name = el.getAttribute?.("name");
    if (name) parts.push(name);
    const id = el.getAttribute?.("id");
    if (id && id !== "undefined") {
      if (doc.querySelector) {
        try {
          const explicitLabel = doc.querySelector(`label[for="${id}"]`);
          if (explicitLabel?.textContent) parts.push(explicitLabel.textContent);
        } catch {
          // ignore UUID/invalid selectors
        }
      }
    }
    const closestLabel = el.closest?.("label");
    if (closestLabel?.textContent) parts.push(closestLabel.textContent);

    // Check af-lib-card-table row header (<th class="td-responsive">)
    const tr = el.closest?.("tr");
    if (tr?.querySelector) {
      const th = tr.querySelector("th");
      if (th?.textContent) parts.push(th.textContent.slice(0, 260));
    }

    // Check nearest af-lib-* component wrapper
    const afWrapper = el.closest?.(
      "af-lib-textarea, af-lib-number, af-lib-select, af-lib-autocomplete, af-lib-auto-complete-multiselect, af-lib-datepicker, af-lib-checkbox, af-lib-oid-text, af-lib-radio-buttons"
    );
    if (afWrapper?.querySelector) {
      const lbl = afWrapper.querySelector("label, eui-label, .eui-label");
      if (lbl?.textContent) parts.push(lbl.textContent.slice(0, 260));
    }

    // Parent walk fallback (up to 3 levels)
    let parent = el.parentElement;
    for (let depth = 0; depth < 3 && parent; depth += 1) {
      const heading = parent.querySelector?.("label, eui-label, .eui-label, .form-label, h3, h4, strong, p");
      if (heading?.textContent) {
        parts.push(heading.textContent.slice(0, 260));
      }
      parent = parent.parentElement;
    }
    return normalizeText(parts.join(" | "));
  }

  function getVisibleControls(root, selector, options = {}) {
    const includeDisabled = Boolean(options.includeDisabled);
    const list = Array.from(root.querySelectorAll(selector || "input, textarea, select"));
    return list.filter((el) => {
      if (!includeDisabled && el.disabled) return false;
      if (el.readOnly || el.getAttribute?.("readonly") !== null) return false;
      const type = String(el.getAttribute?.("type") || "").toLowerCase();
      if (type === "hidden" || type === "file" || type === "submit" || type === "button") {
        return false;
      }
      return true;
    });
  }

  function findControlByPatterns(root, patterns, options = {}) {
    const doc = root.ownerDocument || root;
    const selector = options.selector || "input, textarea, select";
    const exclude = options.exclude || new Set();
    const controls = getVisibleControls(root, selector, {
      includeDisabled: options.includeDisabled,
    }).filter((c) => !exclude.has(c));

    for (const pat of patterns) {
      const re = pat instanceof RegExp ? pat : new RegExp(pat, "i");
      for (const ctrl of controls) {
        const meta = getLabelTextForControl(ctrl, doc);
        if (re.test(meta)) return ctrl;
      }
    }
    return null;
  }

  /**
   * Matches Angular select[euiselect] prioritizing visible option text
   * because live options use prefixed values like "1: 6", "2: false", "1: true".
   */
  function setNativeSelect(el, rawTarget, dryRun = false) {
    if (!el || rawTarget === undefined || rawTarget === null) return false;
    const target = normalizeText(rawTarget);
    const options = Array.from(el.options || el.querySelectorAll("option"));
    const match =
      options.find((o) => normalizeText(o.textContent) === target) ||
      options.find((o) => normalizeText(o.textContent).includes(target)) ||
      options.find((o) => normalizeText(o.value) === target) ||
      options.find((o) => {
        const v = normalizeText(o.value);
        // Handle Angular "1: 6" / "2: false" format
        const stripped = v.includes(":") ? v.split(":").slice(1).join(":").trim() : v;
        return stripped === target && stripped.length > 0;
      });
    if (!match) return false;
    if (dryRun) return true;
    el.value = match.value;
    match.selected = true;
    dispatchAngularEvents(el);
    return true;
  }

  /**
   * Handles EC eUI `eui-autocomplete` inputs whose options open inside `div.cdk-overlay-container`.
   * Checks existing `eui-chip` items first to avoid duplicating topics/chips.
   */
  async function selectEuiAutocomplete(el, rawTarget, dryRun = false) {
    if (!el || !rawTarget) return false;
    const target = normalizeText(rawTarget);
    const host = el.closest?.("af-lib-auto-complete-multiselect, eui-autocomplete, af-lib-autocomplete");
    if (host?.querySelectorAll) {
      // Strictly scope to multiselect chip container so card status chips are ignored
      const chipSelector =
        host.tagName?.toUpperCase() === "AF-LIB-AUTO-COMPLETE-MULTISELECT"
          ? "af-lib-auto-complete-multiselect eui-chip"
          : "eui-chip";
      const existingChips = Array.from(
        host.querySelectorAll(chipSelector).length > 0
          ? host.querySelectorAll(chipSelector)
          : host.querySelectorAll("eui-chip")
      );
      if (existingChips.some((ch) => normalizeText(ch.textContent).includes(target))) {
        return true; // already selected
      }
    }
    if (dryRun) return true;

    safeClick(el, false);
    if (typeof el.focus === "function") el.focus();
    setNativeValue(el, rawTarget, false);
    await sleep(180);

    const doc = el.ownerDocument || globalThis.document;
    const overlay = doc.querySelector?.("div.cdk-overlay-container") || doc;
    const opts = Array.from(
      overlay.querySelectorAll(
        '.eui-autocomplete__option, [role="option"], mat-option, .eui-dropdown-item, .cdk-overlay-pane button, .cdk-overlay-pane li'
      )
    );
    const matchedOpt =
      opts.find((o) => normalizeText(o.textContent) === target) ||
      opts.find((o) => normalizeText(o.textContent).includes(target));
    if (matchedOpt) {
      safeClick(matchedOpt, false);
      await sleep(120);
      return true;
    }
    return false;
  }

  async function setSelectOrCombobox(el, rawTarget, dryRun = false) {
    if (!el || rawTarget === undefined || rawTarget === null) return false;
    const tag = String(el.tagName || "").toUpperCase();
    if (tag === "SELECT") {
      return setNativeSelect(el, rawTarget, dryRun);
    }
    return selectEuiAutocomplete(el, rawTarget, dryRun);
  }

  function detectSectionFromUrl(hashOrUrl) {
    const raw = String(hashOrUrl || globalThis.location?.hash || "");
    const clean = raw.toLowerCase();
    if (clean.includes("participating-organisations") || clean.includes("participating-organizations")) {
      return "participating-organisations";
    }
    if (clean.includes("project-objectives")) return "project-objectives";
    if (clean.includes("quality-standards")) return "quality-standards";
    if (clean.includes("follow-up") || clean.includes("followup")) return "follow-up";
    if (clean.includes("project-summary")) return "project-summary";
    if (clean.includes("application-conditions") || clean.includes("pre-submission") || clean.includes("checklist")) {
      return "application-conditions";
    }
    if (clean.includes("background")) return "background";
    if (/\/activities\/\d+/.test(clean)) return "activity-detail";
    if (clean.includes("activities") || clean.includes("work-packages")) return "activities";
    if (clean.includes("budget")) return "budget";
    if (clean.includes("annex")) return "annexes";
    if (clean.includes("context")) return "context";
    return "context";
  }

  function findMenuLinkForSection(doc, sectionKey) {
    const candidates = Array.from(
      doc.querySelectorAll(
        'af-lib-navigation-menu a.eui-menu-item__link, a.eui-menu-item__link, nav a, [role="menuitem"] a, [role="treeitem"]'
      )
    );
    // 1. Exact href suffix match (most reliable on live eUI portal)
    for (const node of candidates) {
      const href = String(node.getAttribute?.("href") || "").toLowerCase();
      if (href.endsWith(`/${sectionKey}`)) return node;
    }
    // 2. Text fallback
    const matchers = SECTION_LABEL_MATCHERS[sectionKey] || [];
    for (const re of matchers) {
      for (const node of candidates) {
        const text = normalizeText(node.textContent || "");
        if (FORBIDDEN_BUTTON_RE.test(text)) continue;
        if (text.length <= 60 && re.test(text)) return node;
      }
    }
    return null;
  }

  function findActivitySubMenuLinks(doc) {
    const candidates = Array.from(
      doc.querySelectorAll(
        'ul.eui-menu-sub a.eui-menu-item__link, a.eui-menu-item__link[href*="/activities/"]'
      )
    );
    return candidates.filter((node) => /\/activities\/\d+$/i.test(String(node.getAttribute?.("href") || "")));
  }

  function makeTracker(section, dryRun = false) {
    const filledFields = [];
    const missedFields = [];
    const skippedFields = [];
    return {
      section,
      dryRun,
      ok(name) {
        filledFields.push(name);
      },
      miss(name) {
        missedFields.push(name);
      },
      skip(name) {
        skippedFields.push(name);
      },
      result(status = "done") {
        return {
          section,
          status: dryRun ? "dry-run" : status,
          filled: filledFields.length,
          missed: missedFields.length,
          skipped: skippedFields.length,
          filledFields,
          missedFields,
          skippedFields,
        };
      },
    };
  }

  // --- SECTION 1: Context ---
  async function fillContext(root, p, opts = {}) {
    const dryRun = Boolean(opts.dryRun);
    const t = makeTracker("context", dryRun);
    const ctx = p.context || {};
    const used = new Set();

    // Note: on live portal, Project title & Project title in English are <textarea euitextarea maxlength="250">
    const titleEnEl = findControlByPatterns(
      root,
      [/project\s*title\s*in\s*english/i],
      { selector: "textarea, input", exclude: used }
    );
    if (titleEnEl && ctx.projectTitleEn) {
      setNativeValue(titleEnEl, smartTruncate(ctx.projectTitleEn, 250), dryRun);
      used.add(titleEnEl);
      t.ok("Project title in English");
    } else if (ctx.projectTitleEn) {
      t.miss("Project title in English");
    }

    const titleEl = findControlByPatterns(
      root,
      [/\bproject\s*title\b(?!.*english)/i],
      { selector: "textarea, input", exclude: used }
    );
    if (titleEl && ctx.projectTitle) {
      setNativeValue(titleEl, smartTruncate(ctx.projectTitle, 250), dryRun);
      used.add(titleEl);
      t.ok("Project title");
    } else if (ctx.projectTitle) {
      t.miss("Project title");
    }

    if (ctx.acronym) {
      const acroEl = findControlByPatterns(root, [/acronym/i], {
        selector: "input",
        exclude: used,
      });
      if (acroEl) {
        setNativeValue(acroEl, ctx.acronym, dryRun);
        used.add(acroEl);
        t.ok("Project Acronym");
      }
    }

    const startEl = findControlByPatterns(root, [/start\s*date/i, /dd\/mm\/yyyy/i], {
      selector: "input",
      exclude: used,
    });
    if (startEl && (ctx.startDate || ctx.startDateEu)) {
      const isNativeDate = String(startEl.getAttribute?.("type") || "").toLowerCase() === "date";
      setNativeValue(
        startEl,
        isNativeDate ? ctx.startDate : ctx.startDateEu || isoToEuDate(ctx.startDate),
        dryRun
      );
      used.add(startEl);
      t.ok("Project start date");
    } else {
      t.miss("Project start date");
    }

    const durEl = findControlByPatterns(root, [/project\s*duration/i, /\bduration\b/i], {
      selector: "select, input",
      exclude: used,
    });
    if (durEl && ctx.durationMonths) {
      const ok = await setSelectOrCombobox(durEl, `${ctx.durationMonths} months`, dryRun);
      if (ok) {
        used.add(durEl);
        t.ok("Project duration");
      } else {
        t.miss("Project duration");
      }
    }

    const naEl = findControlByPatterns(
      root,
      [/please\s*select\s*the\s*national\s*agency/i, /national\s*agency/i],
      { selector: "input, select", exclude: used }
    );
    if (naEl && ctx.nationalAgencyCode) {
      const ok = await setSelectOrCombobox(naEl, ctx.nationalAgencyCode, dryRun);
      if (ok) {
        used.add(naEl);
        t.ok("National Agency");
      } else {
        t.miss("National Agency");
      }
    }

    const langMap = {
      TR: "Turkish",
      EN: "English",
      DE: "German",
      FR: "French",
      ES: "Spanish",
      IT: "Italian",
      PL: "Polish",
    };
    const langTarget =
      langMap[String(ctx.applicationLanguage || "TR").toUpperCase()] ||
      ctx.applicationLanguage ||
      "Turkish";
    const langEl = findControlByPatterns(root, [/language\s*used/i, /\blanguage\b/i], {
      selector: "select, input",
      exclude: used,
    });
    if (langEl) {
      const ok = await setSelectOrCombobox(langEl, langTarget, dryRun);
      if (ok) {
        used.add(langEl);
        t.ok("Form language");
      } else {
        t.miss("Form language");
      }
    }

    if (ctx.ka1ProjectType) {
      const targetVal =
        ctx.ka1ProjectType === "mobility_consortium_coordinator" ? "45100252" : "52469492";
      const radio =
        root.querySelector?.(
          `input[type="radio"][name="erasmusAccreditationType"][value="${targetVal}"]`
        ) ||
        findControlByPatterns(
          root,
          ctx.ka1ProjectType === "mobility_consortium_coordinator"
            ? [/consortium\s*coordinator/i]
            : [/individual\s*organisation/i],
          { selector: 'input[type="radio"]' }
        );
      if (radio) {
        if (!dryRun && !radio.checked) {
          safeClick(radio, false);
          if (!radio.checked) {
            radio.checked = true;
            dispatchAngularEvents(radio);
          }
        }
        t.ok("Project type radio");
      } else {
        t.miss("Project type radio");
      }
    }

    return t.result();
  }

  // --- SECTION 2: Participating organisations ---
  async function fillParticipatingOrganisations(root, p, opts = {}) {
    const dryRun = Boolean(opts.dryRun);
    const t = makeTracker("participating-organisations", dryRun);
    const po = p.participatingOrganisations || {};
    const applicant = (po.organisations || [])[0];
    const used = new Set();

    if (applicant?.oid) {
      const oidEl =
        root.querySelector?.('af-lib-oid-text input:not([readonly])') ||
        findControlByPatterns(root, [/please\s*enter\s*an\s*organisation\s*id/i, /organisation\s*id/i, /\boid\b/i], {
          selector: "input",
          exclude: used,
        });
      if (oidEl) {
        setNativeValue(oidEl, applicant.oid, dryRun);
        used.add(oidEl);
        t.ok("Applicant OID");
        if (!dryRun) await sleep(350);
      } else {
        t.miss("Applicant OID");
      }
    }

    if (typeof po.hasSupportingOrganisations === "boolean") {
      const wanted = po.hasSupportingOrganisations ? "Yes" : "No";
      const suppEl = findControlByPatterns(root, [/supporting\s*organisations?/i], {
        selector: "select",
        exclude: used,
      });
      if (suppEl) {
        const ok = await setSelectOrCombobox(suppEl, wanted, dryRun);
        if (ok) {
          used.add(suppEl);
          t.ok(`Supporting organisations (${wanted})`);
        } else {
          t.miss("Supporting organisations");
        }
      } else {
        t.miss("Supporting organisations");
      }
    }

    return t.result();
  }

  // --- SECTION 3: Background ---
  async function fillBackground(root, p, opts = {}) {
    const dryRun = Boolean(opts.dryRun);
    const t = makeTracker("background", dryRun);
    const bp = p.background || {};
    const used = new Set();

    // ORS profile & past participation radios are often disabled on the live portal — skip cleanly!
    const radioChecks = [
      ["isPublicBody", "Public body (ORS)"],
      ["isNonProfit", "Non-profit (ORS)"],
      ["isNewcomer", "Newcomer (ORS)"],
      ["isLessExperienced", "Less experienced (ORS)"],
      ["isFirstTimeApplicant", "First time applicant (ORS)"],
    ];
    for (const [rName, label] of radioChecks) {
      const r = root.querySelector?.(`input[type="radio"][name="${rName}"]`);
      if (r && r.disabled) {
        t.skip(`${label} [read-only from ORS]`);
      }
    }

    const typeOrgEl = findControlByPatterns(
      root,
      [/type\s*of\s*organisation/i],
      { selector: "input, select", exclude: used }
    );
    if (typeOrgEl && bp.organisationType) {
      const ok = await setSelectOrCombobox(typeOrgEl, bp.organisationType, dryRun);
      if (ok) {
        used.add(typeOrgEl);
        t.ok("Type of organisation");
      } else {
        t.miss("Type of organisation");
      }
    }

    const pairs = [
      [
        "i. Main activities",
        [/main\s*activities/i, /learning\s*programmes/i],
        bp.mainActivitiesAndProgrammes,
        "textarea",
      ],
      [
        "ii. Learner profiles",
        [/people\s*attending/i, /profiles\s*and\s*age/i, /fewer\s*opportunities/i],
        bp.learnerProfilesAndFewerOpportunities,
        "textarea",
      ],
      // Live af-lib-number inputs are <input type="text" euiinputtext>, NOT type="number"!
      ["iii. Years of experience", [/years\s*of\s*experience/i], bp.yearsOfExperience, "input"],
      ["Number of learners", [/number\s*of\s*learners/i], bp.numberOfLearners, "input"],
      [
        "Number of teaching staff",
        [/number\s*of\s*teaching\s*staff/i, /teaching\s*staff/i],
        bp.numberOfTeachingStaff,
        "input",
      ],
      [
        "Number of non-teaching staff",
        [/non[\s-]*teaching\s*staff/i],
        bp.numberOfNonTeachingStaff,
        "input",
      ],
      [
        "Past participation comments",
        [/past\s*participation/i, /comments.*past/i],
        bp.pastParticipationComments,
        "textarea",
      ],
    ];

    for (const [label, patterns, val, sel] of pairs) {
      if (val === undefined || val === null || val === "") continue;
      const ctrl = findControlByPatterns(root, patterns, { selector: sel, exclude: used });
      if (!ctrl) {
        t.miss(label);
        continue;
      }
      setNativeValue(ctrl, val, dryRun);
      used.add(ctrl);
      t.ok(label);
    }

    return t.result();
  }

  // --- SECTION 4: Project objectives (Needs + af-lib-form-multiplier + eui-autocomplete Topics) ---
  async function fillProjectObjectives(root, p, opts = {}) {
    const dryRun = Boolean(opts.dryRun);
    const t = makeTracker("project-objectives", dryRun);
    const po = p.projectObjectives || {};
    const used = new Set();

    // 1. Needs & challenges textarea (wrapped in fe-lib-form > div.row > af-lib-textarea, maxlength 4000)
    const needsEl =
      Array.from(root.querySelectorAll('fe-lib-form textarea[maxlength="4000"], textarea[maxlength="4000"]')).find(
        (el) => !el.closest?.("af-lib-card-table")
      ) ||
      findControlByPatterns(
        root,
        [/most\s*important\s*needs/i, /needs\s*and\s*challenges/i],
        { selector: "textarea", exclude: used }
      );
    if (needsEl && po.needsAndChallenges) {
      setNativeValue(needsEl, po.needsAndChallenges, dryRun);
      used.add(needsEl);
      t.ok("Needs and challenges");
    } else if (po.needsAndChallenges) {
      t.miss("Needs and challenges");
    }

    // 2. Objectives repeater (af-lib-form-multiplier > af-lib-card)
    const desiredObjectives = Array.isArray(po.objectivesList) ? po.objectivesList : [];
    const getCards = () =>
      Array.from(root.querySelectorAll("af-lib-form-multiplier af-lib-card"));

    if (desiredObjectives.length > 0) {
      // Icon-only button with empty textContent: MUST match by aria-label="Add objective"
      const addBtn = root.querySelector?.('button[aria-label="Add objective"]');
      if (!dryRun && addBtn) {
        for (let attempt = 0; attempt < 10; attempt += 1) {
          if (getCards().length >= desiredObjectives.length) break;
          safeClick(addBtn, false);
          await sleep(160);
        }
      }

      const cards = getCards();
      const targetCount = dryRun
        ? Math.min(cards.length, desiredObjectives.length)
        : desiredObjectives.length;

      for (let idx = 0; idx < targetCount; idx += 1) {
        const card = cards[idx];
        const obj = desiredObjectives[idx];
        if (!card) {
          t.miss(`Objective ${idx + 1} card`);
          continue;
        }
        // Expand collapsed objective card if needed
        if (!dryRun) {
          const expander = card.querySelector?.('button[aria-label="collapsed"]');
          if (expander) {
            safeClick(expander, false);
            await sleep(120);
          }
        }
        const textareas = getVisibleControls(card, "textarea");
        const titleTa =
          findControlByPatterns(card, [/what\s*do\s*you\s*want\s*to\s*achieve/i, /\btitle\b/i], {
            selector: "textarea, input",
          }) || textareas[0];
        const explTa =
          findControlByPatterns(card, [/which\s*needs\s*and\s*challenges/i, /\bexplanation\b/i], {
            selector: "textarea",
          }) || textareas[1];
        const measTa =
          findControlByPatterns(card, [/measuring\s*success/i, /evaluate/i], {
            selector: "textarea",
          }) || textareas[2];

        if (titleTa) {
          setNativeValue(titleTa, obj.title || "", dryRun);
          t.ok(`Objective ${idx + 1} Title`);
        } else {
          t.miss(`Objective ${idx + 1} Title`);
        }
        if (explTa) {
          setNativeValue(explTa, obj.explanation || "", dryRun);
          t.ok(`Objective ${idx + 1} Explanation`);
        } else {
          t.miss(`Objective ${idx + 1} Explanation`);
        }
        if (measTa) {
          setNativeValue(measTa, obj.measuringSuccess || "", dryRun);
          t.ok(`Objective ${idx + 1} Measuring success`);
        } else {
          t.miss(`Objective ${idx + 1} Measuring success`);
        }
      }
      if (dryRun && cards.length < desiredObjectives.length) {
        t.skip(
          `Add objective button found=${Boolean(addBtn)} (current cards: ${cards.length}, desired: ${desiredObjectives.length})`
        );
      }
    }

    // 3. Topics multi-select (af-lib-auto-complete-multiselect -> eui-autocomplete)
    const topics = Array.isArray(po.topics) ? po.topics.slice(0, 3) : [];
    if (topics.length > 0) {
      const topicInput =
        root.querySelector?.(
          'af-lib-auto-complete-multiselect input.eui-autocomplete__input, af-lib-auto-complete-multiselect input'
        ) ||
        findControlByPatterns(
          root,
          [/up\s*to\s*three\s*topics/i, /what\s*topics/i],
          { selector: "input", exclude: used }
        );
      if (topicInput) {
        for (const topic of topics) {
          const ok = await selectEuiAutocomplete(topicInput, topic, dryRun);
          if (ok) t.ok(`Topic: ${topic}`);
          else t.miss(`Topic: ${topic}`);
        }
      } else {
        t.miss("Topics multi-select");
      }
    }

    return t.result();
  }

  // --- SECTION 5a: Activities list page (/activities) ---
  async function fillActivitiesList(root, p, opts = {}) {
    const dryRun = Boolean(opts.dryRun);
    const t = makeTracker("activities", dryRun);
    const activities = Array.isArray(p.activities) ? p.activities : [];
    const flows = activities.filter((a) => a && a.flowCode);
    if (flows.length === 0) return t.result();

    const addBtn = root.querySelector?.('button[aria-label="Add activity"]');
    const getCards = () =>
      Array.from(root.querySelectorAll("af-lib-form-multiplier af-lib-card"));

    if (!dryRun && addBtn) {
      for (let attempt = 0; attempt < 5; attempt += 1) {
        if (getCards().length >= flows.length) break;
        safeClick(addBtn, false);
        await sleep(160);
      }
    }

    const cards = getCards();
    const count = dryRun ? Math.min(cards.length, flows.length) : flows.length;
    for (let i = 0; i < count; i += 1) {
      const card = cards[i];
      const flow = flows[i];
      const selectEl = card?.querySelector?.("select");
      const labelEn = ACTIVITY_TYPE_LABELS_EN[flow.activityType] || "Job-shadowing";
      if (selectEl) {
        const ok = setNativeSelect(selectEl, labelEn, dryRun);
        if (ok) t.ok(`Activity ${i + 1} type (${labelEn})`);
        else t.miss(`Activity ${i + 1} type`);
      } else {
        t.miss(`Activity ${i + 1} select`);
      }
    }
    if (dryRun && addBtn) {
      t.skip(`Add activity button present (cards: ${cards.length})`);
    }
    return t.result();
  }

  // --- SECTION 5b: Activity detail sub-route (/activities/1, /activities/2...) ---
  async function fillActivityDetail(root, p, flowIndex = 0, opts = {}) {
    const dryRun = Boolean(opts.dryRun);
    const t = makeTracker(`activity-detail-${flowIndex + 1}`, dryRun);
    const flows = (Array.isArray(p.activities) ? p.activities : []).filter((a) => a && a.flowCode);
    const flow = flows[flowIndex] || flows[0];
    if (!flow) return t.result();

    const tables = Array.from(root.querySelectorAll("af-lib-table-v2"));
    if (tables[0]) {
      const rows = Array.from(tables[0].querySelectorAll("tbody tr"));
      if (rows.length === 0 && !dryRun) {
        const addFlowBtn = root.querySelector?.('button[aria-label="Add"]');
        if (addFlowBtn) {
          safeClick(addFlowBtn, false);
          await sleep(180);
        }
      }
      const firstRow = tables[0].querySelector?.("tbody tr");
      if (firstRow) {
        const destSel = firstRow.querySelector?.("select");
        if (destSel) {
          const countryName =
            COUNTRY_NAME_BY_ISO2[flow.destinationCountryIso2] || flow.destinationCountryIso2;
          const ok = setNativeSelect(destSel, countryName, dryRun);
          if (ok) t.ok(`Destination country (${countryName})`);
          else t.miss("Destination country");
        }
        const numInputs = Array.from(firstRow.querySelectorAll?.('input[type="text"]') || []);
        if (numInputs[0]) {
          setNativeValue(numInputs[0], flow.participantsCount, dryRun);
          t.ok("Participants count");
        }
        if (numInputs[1]) {
          setNativeValue(numInputs[1], flow.durationDays, dryRun);
          t.ok("Duration (days)");
        }
        if (numInputs[2] && flow.accompanyingPersonsCount !== undefined) {
          setNativeValue(numInputs[2], flow.accompanyingPersonsCount, dryRun);
          t.ok("Accompanying persons");
        }
        if (numInputs[3] && flow.accompanyingDurationDays !== undefined) {
          setNativeValue(numInputs[3], flow.accompanyingDurationDays, dryRun);
          t.ok("Accompanying duration (days)");
        }
      } else {
        t.miss("Table 1 mobility flow row");
      }
    }

    if (tables[1]) {
      const row2 = tables[1].querySelector?.("tbody tr");
      if (row2) {
        const nums = Array.from(row2.querySelectorAll?.('input[type="text"]') || []);
        const chks = Array.from(row2.querySelectorAll?.('input[type="checkbox"]') || []);
        if (nums[0] && flow.fewerOpportunitiesCount !== undefined) {
          setNativeValue(nums[0], flow.fewerOpportunitiesCount, dryRun);
          t.ok("Fewer opportunities");
        }
        if (nums[1] && flow.nonTeachingStaffCount !== undefined) {
          setNativeValue(nums[1], flow.nonTeachingStaffCount, dryRun);
          t.ok("Non-teaching staff");
        }
        if (chks[0]) {
          setCheckbox(chks[0], Boolean(flow.blendedMobility), dryRun);
          t.ok("Blended mobility");
        }
        if (chks[1]) {
          setCheckbox(chks[1], Boolean(flow.greenTravel), dryRun);
          t.ok("Green travel");
        }
      }
    }

    // Description section: 4 textareas + af-lib-checkbox-list
    const used = new Set();
    const descPairs = [
      ["i. Planned content", [/planned\s*content/i], flow.plannedContentAndProfiles],
      ["ii. Expected learning outcomes", [/expected\s*learning\s*outcomes/i], flow.expectedLearningOutcomes],
      ["iii. Evaluate learning outcomes", [/evaluate\s*the\s*learning\s*outcomes/i], flow.learningOutcomesEvaluation],
      ["v. Hosting organisation search", [/find\s*hosting\s*organisations?/i], flow.hostingOrgSearchAndProfile],
    ];
    for (const [label, pats, val] of descPairs) {
      if (!val) continue;
      const ta = findControlByPatterns(root, pats, { selector: "textarea", exclude: used });
      if (ta) {
        setNativeValue(ta, val, dryRun);
        used.add(ta);
        t.ok(label);
      } else {
        t.miss(label);
      }
    }

    const objChecks = Array.from(
      root.querySelectorAll('af-lib-checkbox-list input[type="checkbox"]')
    );
    if (objChecks.length > 0) {
      const linked = Array.isArray(flow.linkedObjectiveIds) ? flow.linkedObjectiveIds : [];
      objChecks.forEach((chk, idx) => {
        const shouldCheck = linked.length === 0 ? idx === 0 : linked.includes(`obj-${idx + 1}`);
        setCheckbox(chk, shouldCheck, dryRun);
      });
      t.ok(`Linked objectives (${objChecks.length} checkboxes)`);
    }

    return t.result();
  }

  // --- SECTION 6: Budget ---
  async function fillBudget(root, p, opts = {}) {
    const dryRun = Boolean(opts.dryRun);
    const t = makeTracker("budget", dryRun);
    const used = new Set();
    const firstFlow = Array.isArray(p.activities) ? p.activities[0] : null;
    if (firstFlow && firstFlow.flowCode) {
      const pairs = [
        ["OLS available count", [/ols\s*is\s*available/i, /\bols\b/i], firstFlow.olsAvailableCount],
        ["Preparatory visit participants", [/preparatory\s*visit/i], firstFlow.preparatoryVisitParticipants],
        ["Inclusion support participants EUR", [/inclusion\s*support\s*for\s*participants/i], firstFlow.inclusionSupportParticipantsEur],
      ];
      for (const [label, pats, val] of pairs) {
        if (val === undefined || val === null) continue;
        const ctrl = findControlByPatterns(root, pats, { selector: "input", exclude: used });
        if (ctrl) {
          setNativeValue(ctrl, val, dryRun);
          used.add(ctrl);
          t.ok(label);
        }
      }
    }
    const finChk = findControlByPatterns(root, [/financial\s*guarantee/i], {
      selector: 'input[type="checkbox"]',
      exclude: used,
    });
    if (finChk) {
      setCheckbox(finChk, Boolean(p.naRequestedFinancialGuarantee), dryRun);
      t.ok("Financial guarantee checkbox");
    }
    return t.result();
  }

  // --- SECTION 7: Quality standards (2 checkboxes) ---
  async function fillQualityStandards(root, p, opts = {}) {
    const dryRun = Boolean(opts.dryRun);
    const t = makeTracker("quality-standards", dryRun);
    const qs = p.qualityStandards || {};
    const chks = getVisibleControls(root, 'input[type="checkbox"]');
    if (chks.length >= 1) {
      setCheckbox(chks[0], qs.readConfirmed !== false, dryRun);
      t.ok("Quality standards read confirmed");
    } else {
      t.miss("Quality standards read confirmed");
    }
    if (chks.length >= 2) {
      setCheckbox(chks[1], qs.evaluationAgreed !== false, dryRun);
      t.ok("Quality standards evaluation agreed");
    } else {
      t.miss("Quality standards evaluation agreed");
    }
    return t.result();
  }

  // --- SECTION 8: Follow-up (6 exact textareas) ---
  async function fillFollowUp(root, p, opts = {}) {
    const dryRun = Boolean(opts.dryRun);
    const t = makeTracker("follow-up", dryRun);
    const fu = p.followUp || {};
    const used = new Set();

    const pairs = [
      ["1. Basic principles", [/basic\s*principles/i], fu.basicPrinciplesContribution],
      ["2. Project team & division of tasks", [/project\s*team/i, /division\s*of\s*tasks/i], fu.projectTeamAndDivisionOfTasks],
      ["3. Integration into regular work", [/integrate\s*the\s*results/i, /regular\s*work/i], fu.integrationIntoRegularWork],
      ["4.i Share within organisation", [/within\s*your\s*organisation/i], fu.shareWithinOrganisation],
      ["4.ii Share with other orgs & public", [/other\s*organisations\s*and\s*the\s*public/i], fu.shareWithOtherOrgsAndPublic],
      ["4.iii Publicly acknowledge EU funding", [/publicly\s*acknowledge/i, /european\s*union\s*funding/i], fu.publiclyAcknowledgeEuFunding],
    ];

    for (const [label, pats, val] of pairs) {
      if (!val) continue;
      const ta = findControlByPatterns(root, pats, { selector: "textarea", exclude: used });
      if (ta) {
        setNativeValue(ta, val, dryRun);
        used.add(ta);
        t.ok(label);
      } else {
        t.miss(label);
      }
    }
    return t.result();
  }

  // --- SECTION 9: Project summary (3×2 boxes, identical English labels disambiguated by DOM order) ---
  async function fillProjectSummary(root, p, opts = {}) {
    const dryRun = Boolean(opts.dryRun);
    const t = makeTracker("project-summary", dryRun);
    const sp = p.projectSummary || {};
    const orderedValues = [
      ["i. Background (TR)", sp.backgroundTr],
      ["i. Background (EN)", sp.backgroundEn],
      ["ii. Objectives (TR)", sp.objectivesTr],
      ["ii. Objectives (EN)", sp.objectivesEn],
      ["iii. Results (TR)", sp.resultsTr],
      ["iii. Results (EN)", sp.resultsEn],
    ];
    const textareas = getVisibleControls(root, "textarea");

    orderedValues.forEach(([label, val], idx) => {
      if (!val) return;
      if (textareas[idx]) {
        setNativeValue(textareas[idx], smartTruncate(val, 500), dryRun);
        t.ok(label);
      } else {
        t.miss(label);
      }
    });
    return t.result();
  }

  // --- SECTION 10: Application conditions (13 live checkboxes incl. mutually-exclusive Russia pair!) ---
  async function fillApplicationConditions(root, p, opts = {}) {
    const dryRun = Boolean(opts.dryRun);
    const t = makeTracker("application-conditions", dryRun);
    const ac = p.applicationConditions || {};
    const chk = p.preSubmissionChecklist || {};
    const doc = root.ownerDocument || root;
    const allChks = getVisibleControls(root, 'input[type="checkbox"]');
    const used = new Set();

    const findChk = (pats, denyPats = []) => {
      for (const el of allChks) {
        if (used.has(el)) continue;
        const meta = getLabelTextForControl(el, doc);
        if (denyPats.some((dr) => dr.test(meta))) continue;
        if (pats.some((re) => re.test(meta))) return el;
      }
      return null;
    };

    const rules = [
      ["EU values adherence", [/article\s*2/i, /charter\s*of\s*fundamental/i], [], ac.euValuesAdherence],
      ["EU values evaluation", [/eu\s*values.*evaluation/i, /part\s*of\s*the\s*criteria/i], [], ac.euValuesEvaluationAgreed],
      ["EU sanctions", [/sanctions|restrictive\s*measures/i], [/russia|50%/i], ac.noEuSanctions],
      // STRICT NEGATIVE-ONLY match for Russia Regulation 833/2014 (NEVER check the affirmative "are established in Russia" / "is subject to EU restrictive" box!)
      [
        "Russia regulation (NOT established)",
        [/not\s+established\s+in\s+russia|not\s+subject\s+to\s+eu\s+restrictive/i],
        [/are\s+established\s+in\s+russia|is\s+subject\s+to\s+eu\s+restrictive/i],
        ac.noRussianOwnership,
      ],
      ["Original content", [/original\s*content/i], [], ac.originalContentAuthored],
      ["No paid external drafting", [/paid\s*or\s*otherwise\s*compensated/i, /external.*drafting/i], [], ac.noExternalPaidDrafting],
      ["Data protection", [/accessible\s*to\s*the\s*authorised|personal\s*data|operational.*capacity/i], [], ac.dataProtectionAcknowledged],
      ["Checklist: eligibility criteria", [/fulfills\s*the\s*eligibility/i], [], chk.fulfills_eligibility_criteria],
      ["Checklist: all fields completed", [/all\s*relevant\s*fields/i], [], chk.all_relevant_fields_completed],
      ["Checklist: correct NA", [/correct\s*national\s*agency/i], [], chk.correct_national_agency_chosen],
      ["Checklist: correct field", [/correct\s*field/i], [], chk.correct_field_chosen],
      ["Checklist: ORS up-to-date", [/organisation\s*registration\s*system|\bors\b/i], [], chk.ors_documents_up_to_date],
    ];

    for (const [label, pats, denyPats, val] of rules) {
      if (typeof val !== "boolean") continue;
      const el = findChk(pats, denyPats);
      if (el) {
        setCheckbox(el, val, dryRun);
        used.add(el);
        t.ok(label);
      } else {
        t.miss(label);
      }
    }

    // Explicitly note affirmative Russia checkbox is left untouched
    const russiaAffirmative = allChks.find(
      (el) =>
        !used.has(el) &&
        /\bare\s+established\s+in\s+russia\b|\bis\s+subject\s+to\s+eu\s+restrictive\b/i.test(
          getLabelTextForControl(el, doc)
        )
    );
    if (russiaAffirmative) {
      t.skip("Russia affirmative box deliberately untouched");
    }

    return t.result();
  }

  const SECTION_RUNNERS = {
    context: fillContext,
    "participating-organisations": fillParticipatingOrganisations,
    background: fillBackground,
    "project-objectives": fillProjectObjectives,
    activities: fillActivitiesList,
    "activity-detail": (root, p, opts) => fillActivityDetail(root, p, opts?.flowIndex || 0, opts),
    budget: fillBudget,
    "quality-standards": fillQualityStandards,
    "follow-up": fillFollowUp,
    "project-summary": fillProjectSummary,
    "application-conditions": fillApplicationConditions,
  };

  async function fillSection(sectionKey, payloadEnvelope, rootArg, options = {}) {
    const doc = rootArg || globalThis.document;
    const p = payloadEnvelope?.euWebformPayload || payloadEnvelope;
    const fn = SECTION_RUNNERS[sectionKey];
    if (!fn) {
      return {
        section: sectionKey,
        status: "manual",
        filled: 0,
        missed: 0,
        skipped: 0,
        filledFields: [],
        missedFields: ["El ile yükleme / gönderim gerekli"],
        skippedFields: [],
      };
    }
    return fn(doc, p, options);
  }

  function updateHud(text, showStop = true) {
    if (typeof document === "undefined" || !document.body) return;
    let hud = document.getElementById("erasmovel-autofill-hud");
    if (!hud) {
      hud = document.createElement("div");
      hud.id = "erasmovel-autofill-hud";
      hud.style.cssText =
        "position:fixed;right:18px;bottom:18px;z-index:2147483647;background:#4c1d95;color:#fff;padding:10px 14px;border-radius:6px;box-shadow:0 8px 24px rgba(0,0,0,.28);font:600 12.5px/1.35 -apple-system,Segoe UI,sans-serif;display:flex;align-items:center;gap:10px;max-width:390px;";
      const span = document.createElement("span");
      span.id = "erasmovel-autofill-hud-text";
      const stopBtn = document.createElement("button");
      stopBtn.id = "erasmovel-autofill-hud-stop";
      stopBtn.textContent = "Durdur";
      stopBtn.style.cssText =
        "background:#ef4444;color:#fff;border:none;border-radius:4px;padding:4px 9px;font-weight:700;cursor:pointer;font-size:11.5px;";
      stopBtn.addEventListener("click", () => {
        stopRequested = true;
      });
      hud.appendChild(span);
      hud.appendChild(stopBtn);
      document.body.appendChild(hud);
    }
    const textEl = document.getElementById("erasmovel-autofill-hud-text");
    const stopEl = document.getElementById("erasmovel-autofill-hud-stop");
    if (textEl) textEl.textContent = text;
    if (stopEl) stopEl.style.display = showStop ? "inline-block" : "none";
  }

  async function runFillAllSections(payloadEnvelope, options = {}) {
    const doc = options.document || globalThis.document;
    const dryRun = Boolean(options.dryRun);
    const onProgress = typeof options.onProgress === "function" ? options.onProgress : () => {};
    const settleMs = typeof options.settleMs === "number" ? options.settleMs : 460;
    const sections = options.sections || KA1_ORDERED_SECTIONS;

    stopRequested = false;
    running = true;
    const report = {
      dryRun,
      startedAt: new Date().toISOString(),
      finishedAt: null,
      stopped: false,
      totalFilled: 0,
      totalMissed: 0,
      sections: [],
    };

    try {
      for (let i = 0; i < sections.length; i += 1) {
        if (stopRequested) {
          report.stopped = true;
          break;
        }
        const sectionKey = sections[i];
        if (!dryRun) {
          updateHud(`ErasMoveL (${i + 1}/${sections.length}): ${sectionKey} dolduruluyor…`, true);
        }

        const navLink = findMenuLinkForSection(doc, sectionKey);
        if (navLink) {
          safeClick(navLink, false); // read-only navigation click allowed
          await sleep(settleMs);
        } else if (typeof options.onNavigate === "function") {
          await options.onNavigate(sectionKey);
          await sleep(settleMs);
        }

        const res = await fillSection(sectionKey, payloadEnvelope, doc, { dryRun });
        report.sections.push(res);
        report.totalFilled += res.filled;
        report.totalMissed += res.missed;
        onProgress({ ...report });

        // After /activities list, also visit activity sub-routes (/activities/1, /activities/2...)
        if (sectionKey === "activities") {
          const subLinks = findActivitySubMenuLinks(doc);
          for (let j = 0; j < subLinks.length; j += 1) {
            if (stopRequested) break;
            safeClick(subLinks[j], false);
            await sleep(settleMs);
            const subRes = await fillSection("activity-detail", payloadEnvelope, doc, {
              dryRun,
              flowIndex: j,
            });
            report.sections.push(subRes);
            report.totalFilled += subRes.filled;
            report.totalMissed += subRes.missed;
            onProgress({ ...report });
          }
        }

        if (!dryRun && globalThis.chrome?.runtime?.sendMessage) {
          try {
            chrome.runtime.sendMessage({ type: "ERASMOVEL_SAVE_RUN_REPORT", report });
            chrome.runtime.sendMessage({ type: "ERASMOVEL_PROGRESS_UPDATE", report });
          } catch {
            // ignore closed popup
          }
        }
        await sleep(Math.min(200, settleMs));
      }

      report.sections.push({
        section: "annexes",
        status: "manual",
        filled: 0,
        missed: 0,
        skipped: 0,
        filledFields: [],
        missedFields: ["Declaration on Honour imzalı PDF el ile yüklenmeli"],
        skippedFields: [],
      });

      report.finishedAt = new Date().toISOString();
      if (!dryRun) {
        updateHud(
          report.stopped
            ? `Durduruldu (${report.totalFilled} alan dolduruldu).`
            : `Tamamlandı: ${report.totalFilled} alan doldu · Submit'e basılmadı.`,
          false
        );
      }
      return report;
    } finally {
      running = false;
    }
  }

  function collectDomDiagnostics(rootArg) {
    const doc = rootArg || globalThis.document;
    const controls = getVisibleControls(doc, "input, textarea, select", {
      includeDisabled: true,
    }).map((el) => ({
      tag: String(el.tagName || "").toLowerCase(),
      type: el.getAttribute?.("type") || "",
      id: el.getAttribute?.("id") || "",
      name: el.getAttribute?.("name") || "",
      disabled: Boolean(el.disabled),
      ariaLabel: el.getAttribute?.("aria-label") || "",
      placeholder: el.getAttribute?.("placeholder") || "",
      maxLength: el.getAttribute?.("maxlength") || "",
      labelHint: getLabelTextForControl(el, doc).slice(0, 140),
    }));
    return {
      url: String(globalThis.location?.href || ""),
      detectedSection: detectSectionFromUrl(),
      collectedAt: new Date().toISOString(),
      controls,
    };
  }

  function mountQuickLaunchPill(payloadEnvelope) {
    if (typeof document === "undefined" || !document.body) return;
    if (document.getElementById("erasmovel-quick-pill")) return;
    const pill = document.createElement("button");
    pill.id = "erasmovel-quick-pill";
    pill.type = "button";
    const action = payloadEnvelope?.euWebformPayload?.context?.actionCode || "";
    pill.textContent = `ErasMoveL (${action}): Tüm Alanları Doldur`;
    pill.style.cssText =
      "position:fixed;right:18px;bottom:18px;z-index:2147483646;background:#5b21b6;color:#fff;border:2px solid #ddd6fe;border-radius:999px;padding:10px 16px;font:700 12.5px/1 -apple-system,Segoe UI,sans-serif;box-shadow:0 8px 24px rgba(76,29,149,.35);cursor:pointer;";
    pill.addEventListener("click", () => {
      pill.remove();
      runFillAllSections(payloadEnvelope);
    });
    document.body.appendChild(pill);
  }

  globalThis.__ERASMOVEL_EU_FILLER__ = {
    detectSectionFromUrl,
    fillSection,
    runFillAllSections,
    collectDomDiagnostics,
    isoToEuDate,
    smartTruncate,
    safeClick,
    KA1_ORDERED_SECTIONS,
  };

  if (globalThis.chrome?.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (!msg || typeof msg !== "object") return false;
      if (msg.type === "ERASMOVEL_RUN_FILL_ALL") {
        runFillAllSections(msg.payload).then((report) => sendResponse({ ok: true, report }));
        return true;
      }
      if (msg.type === "ERASMOVEL_RUN_FILL_CURRENT") {
        const sec = detectSectionFromUrl();
        fillSection(sec, msg.payload).then((res) =>
          sendResponse({
            ok: true,
            report: {
              totalFilled: res.filled,
              totalMissed: res.missed,
              sections: [res],
            },
          })
        );
        return true;
      }
      if (msg.type === "ERASMOVEL_STOP_FILL") {
        stopRequested = true;
        sendResponse({ ok: true, running });
        return false;
      }
      if (msg.type === "ERASMOVEL_COLLECT_DOM_DIAGNOSTICS") {
        sendResponse({ ok: true, diagnostics: collectDomDiagnostics() });
        return false;
      }
      return false;
    });

    chrome.runtime.sendMessage({ type: "ERASMOVEL_GET_STATE" }, (res) => {
      if (!res?.ok || !res.activePayload) return;
      const hash = String(globalThis.location?.hash || "");
      if (!hash.includes("/forms/")) return;
      if (res.autoFillOnOpen) {
        setTimeout(() => runFillAllSections(res.activePayload), 1200);
      } else if (res.showFloatingBar) {
        mountQuickLaunchPill(res.activePayload);
      }
    });
  }
})();
