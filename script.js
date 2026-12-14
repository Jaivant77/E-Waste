/**
 * EcoRoute — E-Waste Segregation & Disposal Routing System
 * Pure Vanilla JavaScript + Browser localStorage Persistence (Offline-ready on Windows)
 */
(function () {
  'use strict';

  /* ========================================================================
     1. CONSTANTS & CONFIGURATION
     ======================================================================== */
  const STORAGE_KEY = 'ecoroute_ewaste_v1_state';
  const ALERT_CAPACITY_PCT = 80;
  const ALERT_STORAGE_DAYS = 30;
  const BIN_ORDER = ['GREEN', 'YELLOW', 'BLUE', 'BLACK'];

  const BIN_META = {
    GREEN: {
      key: 'GREEN',
      name: 'GREEN – Reuse',
      shortName: 'GREEN',
      purpose: 'Reuse (After Data Wiping)',
      badgeClass: 'bin-badge-GREEN',
      fillClass: 'fill-green',
      cardClass: 'bin-card-GREEN',
      dashClass: 'bin-green'
    },
    YELLOW: {
      key: 'YELLOW',
      name: 'YELLOW – Refurbish',
      shortName: 'YELLOW',
      purpose: 'Refurbish & Repair Stream',
      badgeClass: 'bin-badge-YELLOW',
      fillClass: 'fill-yellow',
      cardClass: 'bin-card-YELLOW',
      dashClass: 'bin-yellow'
    },
    BLUE: {
      key: 'BLUE',
      name: 'BLUE – Recycle',
      shortName: 'BLUE',
      purpose: 'Material Recovery & Recycling',
      badgeClass: 'bin-badge-BLUE',
      fillClass: 'fill-blue',
      cardClass: 'bin-card-BLUE',
      dashClass: 'bin-blue'
    },
    BLACK: {
      key: 'BLACK',
      name: 'BLACK – Battery Stream',
      shortName: 'BLACK',
      purpose: 'Battery Containment Stream',
      badgeClass: 'bin-badge-BLACK',
      fillClass: 'fill-black',
      cardClass: 'bin-card-BLACK',
      dashClass: 'bin-black'
    },
    SAND_TRAY: {
      key: 'SAND_TRAY',
      name: 'SAND TRAY – Hazard Isolation',
      shortName: 'SAND TRAY',
      purpose: 'Separate Dry Sand Tray (Swollen Batteries)',
      badgeClass: 'bin-badge-SAND_TRAY',
      fillClass: 'fill-critical',
      cardClass: '',
      dashClass: ''
    }
  };

  const VIEW_HEADERS = {
    dashboard: {
      title: 'Dashboard',
      subtitle: 'Real-time e-waste segregation, bin capacities, and collection alerts'
    },
    'sort-register': {
      title: 'Smart Sort & Register',
      subtitle: 'Classify e-waste streams safely, generate tags, and save to local storage'
    },
    bins: {
      title: 'Bin Monitoring',
      subtitle: 'Monitor GREEN, YELLOW, BLUE, BLACK bin fill levels, 80% alerts, and 30-day limits'
    },
    history: {
      title: 'Item History',
      subtitle: 'Search, filter, edit, delete, and export registered e-waste records'
    },
    collection: {
      title: 'Collection Management',
      subtitle: 'Verify authorized receivers manually before completing bin handovers'
    }
  };

  const CONDITION_LABELS = {
    working: {
      working: 'Working',
      faulty: 'Faulty',
      not_working: 'Not Working'
    },
    battery: {
      none: 'No Battery',
      intact: 'Intact Battery',
      loose_damaged: 'Loose / Damaged Battery',
      swollen: 'Swollen Battery'
    },
    repair: {
      repairable: 'Repairable',
      non_repairable: 'Non-Repairable',
      na: 'N/A'
    }
  };

  /* ========================================================================
     2. APPLICATION STATE & DOM REFERENCES
     ======================================================================== */
  let state = null;
  let currentView = 'dashboard';
  let pendingConfirmAction = null;

  const dom = {};

  function cacheDom() {
    dom.sidebar = document.getElementById('sidebar');
    dom.sidebarBackdrop = document.getElementById('sidebar-backdrop');
    dom.pageTitle = document.getElementById('page-title');
    dom.pageSubtitle = document.getElementById('page-subtitle');
    dom.demoBadge = document.getElementById('demo-mode-badge');

    dom.navBadgeAlerts = document.getElementById('nav-badge-alerts');
    dom.navBadgeBins = document.getElementById('nav-badge-bins');
    dom.navBadgeHistory = document.getElementById('nav-badge-history');
    dom.navBadgeCollection = document.getElementById('nav-badge-collection');

    // Dashboard
    dom.dashHazardBanner = document.getElementById('dashboard-hazard-banner');
    dom.kpiTotal = document.getElementById('kpi-total-items');
    dom.kpiTotalMeta = document.getElementById('kpi-total-meta');
    dom.kpiAwaiting = document.getElementById('kpi-awaiting-count');
    dom.kpiAwaitingMeta = document.getElementById('kpi-awaiting-meta');
    dom.kpiAlerts = document.getElementById('kpi-alerts-count');
    dom.kpiAlertsMeta = document.getElementById('kpi-alerts-meta');
    dom.kpiCollected = document.getElementById('kpi-collected-count');
    dom.kpiCollectedMeta = document.getElementById('kpi-collected-meta');
    dom.dashBinCards = document.getElementById('dashboard-bin-cards');
    dom.dashAlertsList = document.getElementById('dashboard-alerts-list');
    dom.dashRecentItems = document.getElementById('dashboard-recent-items');
    dom.dashAwaitingList = document.getElementById('dashboard-awaiting-list');

    // Sort & Register
    dom.sortForm = document.getElementById('sort-form');
    dom.itemName = document.getElementById('item-name');
    dom.itemCategory = document.getElementById('item-category');
    dom.workingCondition = document.getElementById('working-condition');
    dom.batteryCondition = document.getElementById('battery-condition');
    dom.repairability = document.getElementById('repairability');
    dom.itemDate = document.getElementById('item-date');
    dom.itemNotes = document.getElementById('item-notes');
    dom.dataWipeGroup = document.getElementById('data-wipe-group');
    dom.itemDataWiped = document.getElementById('item-data-wiped');
    dom.swollenWarning = document.getElementById('swollen-safety-warning');
    dom.decisionTagPreview = document.getElementById('decision-tag-preview');
    dom.decisionBody = document.getElementById('sorting-decision-body');
    dom.regSuccessCard = document.getElementById('registration-success-card');

    // Bins
    dom.binsAlertsSummary = document.getElementById('bins-alerts-summary');
    dom.binCardsGrid = document.getElementById('bin-cards-grid');
    dom.sandTraySection = document.getElementById('sand-tray-section');

    // History
    dom.historyCount = document.getElementById('history-count');
    dom.historySearch = document.getElementById('history-search');
    dom.filterBin = document.getElementById('filter-bin');
    dom.filterStatus = document.getElementById('filter-status');
    dom.filterCategory = document.getElementById('filter-category');
    dom.filterSort = document.getElementById('filter-sort');
    dom.filterAged = document.getElementById('filter-aged');
    dom.historyTableWrapper = document.getElementById('history-table-wrapper');
    dom.historyTbody = document.getElementById('history-tbody');
    dom.historyEmptyState = document.getElementById('history-empty-state');

    // Collection
    dom.collectionBinsGrid = document.getElementById('collection-bins-grid');
    dom.handoverCountLabel = document.getElementById('handover-count-label');
    dom.handoverLogBody = document.getElementById('handover-log-body');

    // Edit Modal
    dom.editModal = document.getElementById('modal-edit-item');
    dom.editForm = document.getElementById('edit-item-form');
    dom.editModalTag = document.getElementById('edit-modal-tag');
    dom.editItemId = document.getElementById('edit-item-id');
    dom.editItemName = document.getElementById('edit-item-name');
    dom.editItemCategory = document.getElementById('edit-item-category');
    dom.editWorking = document.getElementById('edit-working-condition');
    dom.editBattery = document.getElementById('edit-battery-condition');
    dom.editRepair = document.getElementById('edit-repairability');
    dom.editDate = document.getElementById('edit-item-date');
    dom.editAssignedBin = document.getElementById('edit-assigned-bin');
    dom.editNotes = document.getElementById('edit-item-notes');
    dom.editDataWiped = document.getElementById('edit-data-wiped');
    dom.editDataWipedGroup = document.getElementById('edit-data-wiped-group');
    dom.editRulePreview = document.getElementById('edit-rule-preview');

    // Handover Modal
    dom.handoverModal = document.getElementById('modal-handover');
    dom.handoverForm = document.getElementById('handover-form');
    dom.handoverModalSubtitle = document.getElementById('handover-modal-subtitle');
    dom.handoverBinKey = document.getElementById('handover-bin-key');
    dom.handoverStatusBox = document.getElementById('handover-verification-status');
    dom.handoverItemsPreview = document.getElementById('handover-items-preview');
    dom.receiverName = document.getElementById('receiver-name');
    dom.receiverId = document.getElementById('receiver-id');
    dom.handoverDate = document.getElementById('handover-date');
    dom.handoverNotes = document.getElementById('handover-notes');
    dom.verifyIdChecked = document.getElementById('verify-id-checked');
    dom.verifyManifestSigned = document.getElementById('verify-manifest-signed');

    // Capacity Modal
    dom.capacityModal = document.getElementById('modal-capacity');
    dom.capacityForm = document.getElementById('capacity-form');
    dom.capacitySubtitle = document.getElementById('capacity-modal-subtitle');
    dom.capacityBinKey = document.getElementById('capacity-bin-key');
    dom.capacityValue = document.getElementById('capacity-value');

    // Confirm Modal
    dom.confirmModal = document.getElementById('modal-confirm');
    dom.confirmTitle = document.getElementById('confirm-modal-title');
    dom.confirmMsg = document.getElementById('confirm-modal-message');
    dom.btnConfirmProceed = document.getElementById('btn-confirm-proceed');

    // Toast
    dom.toastContainer = document.getElementById('toast-container');
  }

  /* ========================================================================
     3. UTILITY FUNCTIONS (DATES, ESCAPING, IDS)
     ======================================================================== */
  /**
   * Returns local today date formatted as YYYY-MM-DD without UTC drift.
   */
  function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  /**
   * Returns local YYYY-MM-DD date string N days prior to today.
   */
  function daysAgoISO(days) {
    const dt = new Date();
    dt.setHours(0, 0, 0, 0);
    dt.setDate(dt.getDate() - days);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  /**
   * Parses YYYY-MM-DD strictly in local time to calculate accurate day age.
   */
  function parseLocalDate(dateStr) {
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
    const parts = dateStr.split('-').map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    if (dt.getFullYear() !== parts[0] || dt.getMonth() !== parts[1] - 1 || dt.getDate() !== parts[2]) {
      return null;
    }
    return dt;
  }

  /**
   * Calculates whole days stored from dateAdded up to local today.
   */
  function getStorageAgeDays(dateStr) {
    const start = parseLocalDate(dateStr);
    if (!start) return 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffMs = today.getTime() - start.getTime();
    return Math.max(0, Math.floor(diffMs / 86400000));
  }

  function formatDateDisplay(dateStr) {
    const dt = parseLocalDate(dateStr);
    if (!dt) return dateStr || '—';
    return dt.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  /**
   * Escapes HTML special characters to keep dynamic rendering XSS-safe.
   */
  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Generates a unique tag number (e.g. EW-2026-0020) and checks collisions.
   */
  function generateNextTagNumber(previewOnly) {
    const year = new Date().getFullYear();
    let seq = state.nextTagSeq || 1;
    const existingTags = new Set(state.items.map((item) => item.tagNumber));
    let candidate = `EW-${year}-${String(seq).padStart(4, '0')}`;

    while (existingTags.has(candidate)) {
      seq += 1;
      candidate = `EW-${year}-${String(seq).padStart(4, '0')}`;
    }

    if (!previewOnly) {
      state.nextTagSeq = seq + 1;
    }
    return candidate;
  }

  function generateNextHandoverId() {
    const year = new Date().getFullYear();
    let seq = state.nextHandoverSeq || 1;
    const existingIds = new Set(state.handovers.map((h) => h.handoverId));
    let candidate = `HND-${year}-${String(seq).padStart(4, '0')}`;
    while (existingIds.has(candidate)) {
      seq += 1;
      candidate = `HND-${year}-${String(seq).padStart(4, '0')}`;
    }
    state.nextHandoverSeq = seq + 1;
    return candidate;
  }

  function createUniqueId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  /* ========================================================================
     4. DEMO SEED & LOCALSTORAGE PERSISTENCE
     ======================================================================== */
  /**
   * Builds a clearly labelled Demo Dataset showcasing all bin streams,
   * 80% bin capacity alert, 30-day storage alert, swollen battery warning,
   * and historical completed handover.
   */
  function buildDemoState() {
    const year = new Date().getFullYear();
    const mkTag = (num) => `EW-${year}-${String(num).padStart(4, '0')}`;

    const seedSpec = [
      // GREEN (3 awaiting collection = 30% of 10)
      {
        seq: 1, name: 'Dell Latitude 5420 Laptop', category: 'Laptop / Computer',
        working: 'working', battery: 'intact', repair: 'na',
        bin: 'GREEN', daysAgo: 2, dataWiped: true, notes: 'SSD wiped & BIOS reset'
      },
      {
        seq: 2, name: 'Apple iPad Air (4th Gen)', category: 'Smartphone / Tablet',
        working: 'working', battery: 'intact', repair: 'na',
        bin: 'GREEN', daysAgo: 5, dataWiped: false, notes: 'Awaiting factory reset confirmation'
      },
      {
        seq: 3, name: 'Cisco Catalyst 2960 Switch', category: 'Networking Equipment',
        working: 'working', battery: 'none', repair: 'na',
        bin: 'GREEN', daysAgo: 10, dataWiped: true, notes: 'Startup config erased'
      },

      // YELLOW (3 awaiting collection = 30% of 10; includes >= 30d alert)
      {
        seq: 4, name: 'HP LaserJet Pro M404dn', category: 'Printer / Peripheral',
        working: 'faulty', battery: 'none', repair: 'repairable',
        bin: 'YELLOW', daysAgo: 35, dataWiped: false, notes: 'Fuser roller replacement needed'
      },
      {
        seq: 5, name: 'Lenovo ThinkPad T14 Gen 2', category: 'Laptop / Computer',
        working: 'faulty', battery: 'intact', repair: 'repairable',
        bin: 'YELLOW', daysAgo: 9, dataWiped: false, notes: 'USB-C charging port repairable'
      },
      {
        seq: 6, name: 'Samsung 27" IPS Monitor', category: 'Monitor / Display',
        working: 'not_working', battery: 'none', repair: 'repairable',
        bin: 'YELLOW', daysAgo: 3, dataWiped: false, notes: 'Power board capacitor fault'
      },

      // BLUE (8 awaiting collection = 80% of 10 -> triggers 80% capacity alert + 1 >= 30d)
      {
        seq: 7, name: 'Damaged Epson Inkjet Printer', category: 'Printer / Peripheral',
        working: 'not_working', battery: 'none', repair: 'non_repairable',
        bin: 'BLUE', daysAgo: 32, dataWiped: false, notes: 'Printhead cracked beyond repair'
      },
      {
        seq: 8, name: 'Corroded Desktop Motherboard', category: 'Laptop / Computer',
        working: 'not_working', battery: 'none', repair: 'non_repairable',
        bin: 'BLUE', daysAgo: 14, dataWiped: false, notes: 'Liquid damage on VRM rails'
      },
      {
        seq: 9, name: 'Cracked 24" LCD Panel', category: 'Monitor / Display',
        working: 'not_working', battery: 'none', repair: 'non_repairable',
        bin: 'BLUE', daysAgo: 11, dataWiped: false, notes: 'Shattered display matrix'
      },
      {
        seq: 10, name: 'Frayed Power & Cat6 Cables Lot', category: 'Cables / Chargers / Accessories',
        working: 'not_working', battery: 'none', repair: 'non_repairable',
        bin: 'BLUE', daysAgo: 7, dataWiped: false, notes: 'Copper recovery batch'
      },
      {
        seq: 11, name: 'Burned-Out Dual-Band Router', category: 'Networking Equipment',
        working: 'not_working', battery: 'none', repair: 'non_repairable',
        bin: 'BLUE', daysAgo: 6, dataWiped: false, notes: 'Surge damage'
      },
      {
        seq: 12, name: 'Shattered Android Handset', category: 'Smartphone / Tablet',
        working: 'not_working', battery: 'none', repair: 'non_repairable',
        bin: 'BLUE', daysAgo: 4, dataWiped: false, notes: 'Battery already removed safely'
      },
      {
        seq: 13, name: 'Dead USB-C Docking Station', category: 'Printer / Peripheral',
        working: 'not_working', battery: 'none', repair: 'non_repairable',
        bin: 'BLUE', daysAgo: 2, dataWiped: false, notes: 'Main controller IC shorted'
      },
      {
        seq: 14, name: 'Non-Functional Flatbed Scanner', category: 'Printer / Peripheral',
        working: 'not_working', battery: 'none', repair: 'non_repairable',
        bin: 'BLUE', daysAgo: 1, dataWiped: false, notes: 'Motor assembly seized'
      },

      // BLACK (2 awaiting collection = 20% of 10)
      {
        seq: 15, name: 'Loose 18650 Li-Ion Cells (6-Pack)', category: 'Loose Battery',
        working: 'not_working', battery: 'loose_damaged', repair: 'non_repairable',
        bin: 'BLACK', daysAgo: 6, dataWiped: false, notes: 'Terminals insulated with tape'
      },
      {
        seq: 16, name: 'Damaged Laptop Battery Pack', category: 'Loose Battery',
        working: 'not_working', battery: 'loose_damaged', repair: 'non_repairable',
        bin: 'BLACK', daysAgo: 1, dataWiped: false, notes: 'Casing cracked; intact cells'
      },

      // SAND TRAY (1 swollen battery hazard awaiting isolation pickup)
      {
        seq: 17, name: 'Swollen Smartphone Li-Po Battery', category: 'Smartphone / Tablet',
        working: 'faulty', battery: 'swollen', repair: 'non_repairable',
        bin: 'SAND_TRAY', daysAgo: 0, dataWiped: false, notes: 'Isolated in dry sand tray #1'
      },

      // COLLECTED DEMO ITEMS (2 historical items)
      {
        seq: 18, name: 'Dell OptiPlex 7080 Micro', category: 'Laptop / Computer',
        working: 'working', battery: 'none', repair: 'na',
        bin: 'GREEN', daysAgo: 22, dataWiped: true, status: 'Collected',
        handoverId: `HND-${year}-0001`, handoverDate: daysAgoISO(12),
        receiverName: 'EcoTech Reuse Center (Demo)', receiverId: 'DEMO-LIC-104',
        notes: 'Demo collected item'
      },
      {
        seq: 19, name: 'ThinkVision 24" Display', category: 'Monitor / Display',
        working: 'working', battery: 'none', repair: 'na',
        bin: 'GREEN', daysAgo: 22, dataWiped: true, status: 'Collected',
        handoverId: `HND-${year}-0001`, handoverDate: daysAgoISO(12),
        receiverName: 'EcoTech Reuse Center (Demo)', receiverId: 'DEMO-LIC-104',
        notes: 'Demo collected item'
      }
    ];

    const items = seedSpec.map((entry) => {
      const rule = evaluateSortingRules({
        category: entry.category,
        workingCondition: entry.working,
        batteryCondition: entry.battery,
        repairability: entry.repair
      });
      return {
        id: `demo_item_${entry.seq}`,
        tagNumber: mkTag(entry.seq),
        name: entry.name,
        category: entry.category,
        workingCondition: entry.working,
        batteryCondition: entry.battery,
        repairability: entry.repair,
        assignedBin: entry.bin,
        sortingReason: rule.reason,
        dataWiped: Boolean(entry.dataWiped),
        notes: entry.notes || '',
        dateAdded: daysAgoISO(entry.daysAgo),
        createdAt: Date.now() - entry.daysAgo * 86400000 - entry.seq * 1000,
        status: entry.status || 'Awaiting Collection',
        handoverId: entry.handoverId || null,
        handoverDate: entry.handoverDate || null,
        receiverName: entry.receiverName || null,
        receiverId: entry.receiverId || null,
        isDemo: true
      };
    });

    const handovers = [
      {
        handoverId: `HND-${year}-0001`,
        bin: 'GREEN',
        itemCount: 2,
        tagNumbers: [mkTag(18), mkTag(19)],
        receiverName: 'EcoTech Reuse Center (Demo)',
        receiverId: 'DEMO-LIC-104',
        handoverDate: daysAgoISO(12),
        notes: 'Demo verified transfer',
        verificationMethod: 'Manual operator verification (Demo record)',
        status: 'Completed',
        isDemo: true
      }
    ];

    return {
      version: 1,
      isDemoSeeded: true,
      nextTagSeq: 20,
      nextHandoverSeq: 2,
      capacities: {
        GREEN: 10,
        YELLOW: 10,
        BLUE: 10,
        BLACK: 10
      },
      items,
      handovers
    };
  }

  /**
   * Loads persisted state from localStorage, or seeds clearly labelled Demo Data
   * only if no prior storage state exists.
   */
  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw === null) {
        const demo = buildDemoState();
        saveState(demo);
        return demo;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.items) || !parsed.capacities) {
        throw new Error('Invalid state structure');
      }
      return {
        version: 1,
        isDemoSeeded: Boolean(parsed.isDemoSeeded),
        nextTagSeq: Number(parsed.nextTagSeq) || 1,
        nextHandoverSeq: Number(parsed.nextHandoverSeq) || 1,
        capacities: {
          GREEN: sanitizeCapacity(parsed.capacities.GREEN),
          YELLOW: sanitizeCapacity(parsed.capacities.YELLOW),
          BLUE: sanitizeCapacity(parsed.capacities.BLUE),
          BLACK: sanitizeCapacity(parsed.capacities.BLACK)
        },
        items: parsed.items,
        handovers: Array.isArray(parsed.handovers) ? parsed.handovers : []
      };
    } catch (err) {
      console.error('Failed to read localStorage state, initializing demo dataset:', err);
      const fallback = buildDemoState();
      saveState(fallback);
      return fallback;
    }
  }

  function sanitizeCapacity(val) {
    const n = parseInt(val, 10);
    return Number.isFinite(n) && n >= 1 && n <= 500 ? n : 10;
  }

  /**
   * Saves the full application state safely to localStorage.
   */
  function saveState(nextState) {
    const target = nextState || state;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(target));
    } catch (err) {
      console.error('Failed to save to localStorage:', err);
      showToast('Storage Error', 'Unable to persist data in browser localStorage.', 'error');
    }
  }

  /* ========================================================================
     5. SMART E-WASTE SORTING RULE ENGINE
     ======================================================================== */
  /**
   * Applies strict segregation priority rules:
   * 1. Swollen batteries -> SAND_TRAY + safety warning
   * 2. Loose or damaged batteries (or Loose Battery stream) -> BLACK bin
   * 3. Working electronic devices -> GREEN bin after data wiping
   * 4. Repairable devices -> YELLOW bin
   * 5. Other non-repairable e-waste -> BLUE bin
   */
  function evaluateSortingRules({ category, workingCondition, batteryCondition, repairability }) {
    // Rule 1: Highest priority safety hazard
    if (batteryCondition === 'swollen') {
      return {
        complete: true,
        assignedBin: 'SAND_TRAY',
        isHazard: true,
        reason: 'Swollen battery detected — isolate immediately in a separate dry sand tray and observe thermal hazard precautions.',
        protocol: 'Do NOT put in standard bins. Place in dry sand/vermiculite tray away from flammables and schedule specialist hazmat pickup.'
      };
    }

    // Rule 2: Loose or damaged battery -> BLACK bin
    if (batteryCondition === 'loose_damaged' || category === 'Loose Battery') {
      const reason = batteryCondition === 'loose_damaged'
        ? 'Loose or damaged battery detected — routed to BLACK battery stream for safe terminal protection and containment.'
        : 'Standalone loose battery item — routed to BLACK battery stream for safe terminal insulation and recovery.';
      return {
        complete: true,
        assignedBin: 'BLACK',
        isHazard: false,
        reason,
        protocol: 'Cover exposed battery terminals with non-conductive tape before placing in the BLACK battery bin.'
      };
    }

    // Rule 3: Working electronic devices -> GREEN bin after data wiping
    if (workingCondition === 'working') {
      return {
        complete: true,
        assignedBin: 'GREEN',
        isHazard: false,
        reason: 'Working electronic device — routed to GREEN reuse bin after verified data wiping / factory reset.',
        protocol: 'Ensure all user data is wiped / factory reset completed before releasing this device into the Reuse stream.'
      };
    }

    // Wait for condition & repairability if non-working electronic item
    if (!workingCondition || !batteryCondition || !repairability || repairability === 'na') {
      return {
        complete: false,
        assignedBin: null,
        isHazard: false,
        reason: 'Select item category, working condition, battery state, and repairability to calculate the recommended stream.',
        protocol: ''
      };
    }

    // Rule 4: Repairable devices -> YELLOW bin
    if (repairability === 'repairable') {
      return {
        complete: true,
        assignedBin: 'YELLOW',
        isHazard: false,
        reason: 'Faulty or non-working device assessed as repairable — routed to YELLOW refurbish bin for diagnostics and repair.',
        protocol: 'Label primary fault symptom and route to the YELLOW refurbishment queue.'
      };
    }

    // Rule 5: Other non-repairable e-waste -> BLUE bin
    return {
      complete: true,
      assignedBin: 'BLUE',
      isHazard: false,
      reason: 'Non-repairable electronic waste with no loose or swollen battery — routed to BLUE recycle bin for certified material recovery.',
      protocol: 'Place into the BLUE recycling stream for disassembly and certified material recovery.'
    };
  }

  /* ========================================================================
     6. METRICS & ALERT COMPUTATION
     ======================================================================== */
  /**
   * Computes current fill count, percentage, 80% capacity flag, and >=30-day
   * stored items for GREEN, YELLOW, BLUE, BLACK bins and SAND_TRAY isolation.
   */
  function computeBinMetrics() {
    const metrics = {};

    BIN_ORDER.forEach((binKey) => {
      const awaiting = state.items.filter(
        (item) => item.assignedBin === binKey && item.status === 'Awaiting Collection'
      );
      const capacity = sanitizeCapacity(state.capacities[binKey]);
      const count = awaiting.length;
      const fillPercent = Math.round((count / capacity) * 100);
      const barPercent = Math.min(100, fillPercent);
      const agedItems = awaiting.filter((item) => getStorageAgeDays(item.dateAdded) >= ALERT_STORAGE_DAYS);
      const oldestDays = awaiting.reduce(
        (max, item) => Math.max(max, getStorageAgeDays(item.dateAdded)),
        0
      );

      metrics[binKey] = {
        meta: BIN_META[binKey],
        awaiting,
        count,
        capacity,
        fillPercent,
        barPercent,
        isCapacityAlert: fillPercent >= ALERT_CAPACITY_PCT,
        isFull: fillPercent >= 100,
        agedItems,
        hasAgedAlert: agedItems.length > 0,
        oldestDays
      };
    });

    const sandAwaiting = state.items.filter(
      (item) => item.assignedBin === 'SAND_TRAY' && item.status === 'Awaiting Collection'
    );
    const sandAged = sandAwaiting.filter((item) => getStorageAgeDays(item.dateAdded) >= ALERT_STORAGE_DAYS);
    metrics.SAND_TRAY = {
      meta: BIN_META.SAND_TRAY,
      awaiting: sandAwaiting,
      count: sandAwaiting.length,
      agedItems: sandAged,
      hasAgedAlert: sandAged.length > 0,
      oldestDays: sandAwaiting.reduce((max, i) => Math.max(max, getStorageAgeDays(i.dateAdded)), 0)
    };

    return metrics;
  }

  /**
   * Generates all active operational alerts across capacity, storage age, and hazards.
   */
  function computeActiveAlerts(metrics) {
    const alerts = [];

    // Hazard alert for swollen batteries in Sand Tray
    if (metrics.SAND_TRAY.count > 0) {
      alerts.push({
        id: 'alert-sand-tray',
        severity: 'critical',
        title: `Swollen Battery Hazard (${metrics.SAND_TRAY.count} isolated in Sand Tray)`,
        description: `Keep isolated in dry sand tray away from combustibles and prioritize specialist hazardous pickup.`,
        actionLabel: 'Schedule Hazard Pickup',
        gotoView: 'collection'
      });
    }

    // 80% capacity alerts & 30-day alerts per bin
    BIN_ORDER.forEach((binKey) => {
      const m = metrics[binKey];
      if (m.isCapacityAlert) {
        alerts.push({
          id: `alert-cap-${binKey}`,
          severity: m.isFull ? 'critical' : 'warning',
          title: `${m.meta.name} at ${m.fillPercent}% capacity (${m.count}/${m.capacity})`,
          description: m.isFull
            ? 'Bin has reached or exceeded 100% capacity. Immediate verified handover required.'
            : 'Bin has reached the 80% capacity threshold. Prepare receiver handover.',
          actionLabel: 'Initiate Handover',
          gotoView: 'collection'
        });
      }

      if (m.hasAgedAlert) {
        alerts.push({
          id: `alert-age-${binKey}`,
          severity: 'warning',
          title: `${m.agedItems.length} item${m.agedItems.length > 1 ? 's' : ''} in ${m.meta.shortName} stored ≥ ${ALERT_STORAGE_DAYS} days`,
          description: `Longest stored item has waited ${m.oldestDays} days. Schedule handover to prevent extended storage.`,
          actionLabel: 'Review Bin',
          gotoView: 'bins'
        });
      }
    });

    if (metrics.SAND_TRAY.hasAgedAlert) {
      alerts.push({
        id: 'alert-age-sand',
        severity: 'critical',
        title: `Swollen battery in Sand Tray stored ≥ ${ALERT_STORAGE_DAYS} days`,
        description: `Oldest hazardous item has waited ${metrics.SAND_TRAY.oldestDays} days. Arrange immediate specialist transfer.`,
        actionLabel: 'Open Collection',
        gotoView: 'collection'
      });
    }

    return alerts;
  }

  /* ========================================================================
     7. RENDERING ALL VIEWS
     ======================================================================== */
  function renderAll() {
    const metrics = computeBinMetrics();
    const alerts = computeActiveAlerts(metrics);

    updateNavigationBadges(metrics, alerts);
    updateDemoIndicator();
    renderDashboard(metrics, alerts);
    renderSortingPreview();
    renderBinMonitoring(metrics, alerts);
    renderItemHistory();
    renderCollectionManagement(metrics);
  }

  function updateNavigationBadges(metrics, alerts) {
    const total = state.items.length;
    const readyBinsCount = [...BIN_ORDER, 'SAND_TRAY'].filter((k) => metrics[k].count > 0).length;

    dom.navBadgeHistory.textContent = String(total);

    if (alerts.length > 0) {
      dom.navBadgeAlerts.textContent = String(alerts.length);
      dom.navBadgeAlerts.classList.remove('is-hidden');
      dom.navBadgeBins.classList.remove('is-hidden');
    } else {
      dom.navBadgeAlerts.classList.add('is-hidden');
      dom.navBadgeBins.classList.add('is-hidden');
    }

    if (readyBinsCount > 0) {
      dom.navBadgeCollection.textContent = String(readyBinsCount);
      dom.navBadgeCollection.classList.remove('is-hidden');
    } else {
      dom.navBadgeCollection.classList.add('is-hidden');
    }
  }

  function updateDemoIndicator() {
    const hasDemoItems = state.items.some((item) => item.isDemo) || state.handovers.some((h) => h.isDemo);
    if (hasDemoItems) {
      dom.demoBadge.classList.remove('is-hidden');
    } else {
      dom.demoBadge.classList.add('is-hidden');
    }
  }

  function renderDashboard(metrics, alerts) {
    const total = state.items.length;
    const awaitingItems = state.items.filter((i) => i.status === 'Awaiting Collection');
    const collectedItems = state.items.filter((i) => i.status === 'Collected');

    dom.kpiTotal.textContent = String(total);
    dom.kpiTotalMeta.textContent = total === 0
      ? 'No e-waste tags registered yet'
      : `${state.items.filter((i) => i.isDemo).length} demo · ${state.items.filter((i) => !i.isDemo).length} operator-added`;

    dom.kpiAwaiting.textContent = String(awaitingItems.length);
    dom.kpiAwaitingMeta.textContent = awaitingItems.length === 0
      ? 'All bins are currently clear'
      : `Across ${[...BIN_ORDER, 'SAND_TRAY'].filter((k) => metrics[k].count > 0).length} active streams`;

    dom.kpiAlerts.textContent = String(alerts.length);
    dom.kpiAlertsMeta.textContent = alerts.length === 0
      ? 'All bins within safe thresholds'
      : 'Requires operator attention';

    dom.kpiCollected.textContent = String(collectedItems.length);
    dom.kpiCollectedMeta.textContent = `${state.handovers.length} verified handover${state.handovers.length === 1 ? '' : 's'}`;

    // Swollen Battery Top Alert Banner on Dashboard
    if (metrics.SAND_TRAY.count > 0) {
      dom.dashHazardBanner.innerHTML = `
        <div class="safety-warning-card section-block" style="margin-top:0;margin-bottom:18px;" role="alert">
          <div class="safety-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
              <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
          </div>
          <div style="flex:1;">
            <h3>Active Sand Tray Isolation: ${metrics.SAND_TRAY.count} Swollen Batter${metrics.SAND_TRAY.count === 1 ? 'y' : 'ies'}</h3>
            <p>Swollen batteries are quarantined in a separate dry sand tray outside standard bins. Arrange verified hazardous collector pickup promptly.</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-goto="collection">Open Collection</button>
        </div>
      `;
    } else {
      dom.dashHazardBanner.innerHTML = '';
    }

    // 4 Bin Status Cards
    dom.dashBinCards.innerHTML = BIN_ORDER.map((binKey) => {
      const m = metrics[binKey];
      const fillBarClass = m.isCapacityAlert ? 'fill-critical' : m.meta.fillClass;
      return `
        <article class="dash-bin-card ${m.meta.dashClass}">
          <div class="dash-bin-top">
            <div>
              <div class="dash-bin-title">${escapeHtml(m.meta.shortName)} Bin</div>
              <div class="dash-bin-sub">${escapeHtml(m.meta.purpose)}</div>
            </div>
            <span class="bin-badge ${m.meta.badgeClass}">${escapeHtml(m.meta.shortName)}</span>
          </div>

          <div class="dash-bin-metrics">
            <span class="dash-bin-pct">${m.fillPercent}%</span>
            <span class="dash-bin-count">${m.count} / ${m.capacity} items</span>
          </div>

          <div class="progress-track" aria-label="${escapeHtml(m.meta.name)} fill ${m.fillPercent}%">
            <div class="progress-fill ${fillBarClass}" style="width:${m.barPercent}%"></div>
          </div>

          <div class="dash-bin-flags">
            ${m.isCapacityAlert ? `<span class="alert-chip alert-chip-danger">≥ 80% Capacity</span>` : ''}
            ${m.hasAgedAlert ? `<span class="alert-chip alert-chip-warn">${m.agedItems.length} ≥ 30 Days</span>` : ''}
            ${!m.isCapacityAlert && !m.hasAgedAlert ? `<span class="alert-chip alert-chip-ok">Normal Status</span>` : ''}
          </div>
        </article>
      `;
    }).join('');

    // Collection Alerts Panel
    if (alerts.length === 0) {
      dom.dashAlertsList.innerHTML = buildEmptyStateHtml(
        'No Active Collection Alerts',
        'All bins are below 80% capacity, no stored item has reached 30 days, and the sand tray is clear.'
      );
    } else {
      dom.dashAlertsList.innerHTML = `
        <div class="alert-list">
          ${alerts.map((a) => `
            <div class="alert-row severity-${a.severity}">
              <div>
                <div class="alert-row-title">${escapeHtml(a.title)}</div>
                <div class="alert-row-desc">${escapeHtml(a.description)}</div>
              </div>
              <button type="button" class="btn btn-secondary btn-xs" data-goto="${a.gotoView}">${escapeHtml(a.actionLabel)}</button>
            </div>
          `).join('')}
        </div>
      `;
    }

    // Recent Registered Items Panel (latest 5)
    const recent = [...state.items]
      .sort((a, b) => (b.dateAdded.localeCompare(a.dateAdded)) || ((b.createdAt || 0) - (a.createdAt || 0)))
      .slice(0, 5);

    if (recent.length === 0) {
      dom.dashRecentItems.innerHTML = buildEmptyStateHtml(
        'No Registered Items Yet',
        'Use Smart Sort & Register to classify your first e-waste item and generate a tracking tag.',
        'Sort & Register Item',
        'sort-register'
      );
    } else {
      dom.dashRecentItems.innerHTML = `
        <div class="compact-list">
          ${recent.map((item) => {
            const bin = BIN_META[item.assignedBin] || BIN_META.BLUE;
            return `
              <div class="compact-item-row">
                <div class="compact-item-main">
                  <div class="compact-item-title">
                    <span class="tag-pill">${escapeHtml(item.tagNumber)}</span>
                    ${escapeHtml(item.name)}
                    ${item.isDemo ? '<span class="demo-pill">DEMO</span>' : ''}
                  </div>
                  <div class="compact-item-meta">
                    <span>${escapeHtml(item.category)}</span>
                    <span>•</span>
                    <span>${formatDateDisplay(item.dateAdded)}</span>
                  </div>
                </div>
                <div class="compact-item-right">
                  <span class="bin-badge ${bin.badgeClass}">${escapeHtml(bin.shortName)}</span>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    // Items Awaiting Collection Panel (oldest first so aged items are prominent)
    const awaitingSorted = [...awaitingItems]
      .sort((a, b) => getStorageAgeDays(b.dateAdded) - getStorageAgeDays(a.dateAdded))
      .slice(0, 8);

    if (awaitingSorted.length === 0) {
      dom.dashAwaitingList.innerHTML = buildEmptyStateHtml(
        'No Items Awaiting Collection',
        'Every registered item has been handed over, or no items are currently stored in bins.',
        'Register New Item',
        'sort-register'
      );
    } else {
      dom.dashAwaitingList.innerHTML = `
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Tag</th>
                <th>Item Name</th>
                <th>Stream</th>
                <th>Stored Since</th>
                <th>Age</th>
              </tr>
            </thead>
            <tbody>
              ${awaitingSorted.map((item) => {
                const age = getStorageAgeDays(item.dateAdded);
                const bin = BIN_META[item.assignedBin] || BIN_META.BLUE;
                const isAged = age >= ALERT_STORAGE_DAYS;
                return `
                  <tr class="${isAged ? 'row-aged' : ''}">
                    <td><span class="tag-pill">${escapeHtml(item.tagNumber)}</span> ${item.isDemo ? '<span class="demo-pill">DEMO</span>' : ''}</td>
                    <td>
                      <div class="item-cell-name">${escapeHtml(item.name)}</div>
                      <div class="item-cell-sub">${escapeHtml(item.category)}</div>
                    </td>
                    <td><span class="bin-badge ${bin.badgeClass}">${escapeHtml(bin.name)}</span></td>
                    <td>${formatDateDisplay(item.dateAdded)}</td>
                    <td>
                      ${isAged
                        ? `<span class="alert-chip alert-chip-warn">${age}d (≥ 30d Alert)</span>`
                        : `<span class="mono">${age}d</span>`}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
  }

  function renderSortingPreview() {
    const inputs = {
      category: dom.itemCategory.value,
      workingCondition: dom.workingCondition.value,
      batteryCondition: dom.batteryCondition.value,
      repairability: dom.repairability.value
    };

    dom.decisionTagPreview.textContent = `Next Tag: ${generateNextTagNumber(true)}`;

    // Live Swollen Battery Warning
    if (inputs.batteryCondition === 'swollen') {
      dom.swollenWarning.classList.remove('is-hidden');
    } else {
      dom.swollenWarning.classList.add('is-hidden');
    }

    const decision = evaluateSortingRules(inputs);

    // Show Data Wipe confirmation checkbox when GREEN bin applies
    if (decision.complete && decision.assignedBin === 'GREEN') {
      dom.dataWipeGroup.classList.remove('is-hidden');
    } else {
      dom.dataWipeGroup.classList.add('is-hidden');
      dom.itemDataWiped.checked = false;
    }

    if (!decision.complete) {
      dom.decisionBody.innerHTML = `
        <div class="decision-box">
          <span class="tag-pill">Awaiting Selection</span>
          <h3 class="decision-stream-title">Select Device &amp; Battery Conditions</h3>
          <p class="decision-reason">${escapeHtml(decision.reason)}</p>
        </div>
      `;
      return;
    }

    const bin = BIN_META[decision.assignedBin];
    dom.decisionBody.innerHTML = `
      <div class="decision-box decision-${bin.key}">
        <span class="bin-badge ${bin.badgeClass}">${escapeHtml(bin.name)}</span>
        <h3 class="decision-stream-title">${escapeHtml(bin.purpose)}</h3>
        <p class="decision-reason"><strong>Reason:</strong> ${escapeHtml(decision.reason)}</p>
        <div class="decision-protocol">
          <strong>Handling Protocol:</strong> ${escapeHtml(decision.protocol)}
        </div>
      </div>
    `;
  }

  function renderBinMonitoring(metrics, alerts) {
    // Alerts Summary Banner
    if (alerts.length > 0) {
      dom.binsAlertsSummary.innerHTML = `
        <div class="alert-list" style="margin-bottom:20px;">
          ${alerts.map((a) => `
            <div class="alert-row severity-${a.severity}">
              <div>
                <div class="alert-row-title">${escapeHtml(a.title)}</div>
                <div class="alert-row-desc">${escapeHtml(a.description)}</div>
              </div>
              ${a.gotoView === 'collection'
                ? `<button type="button" class="btn btn-secondary btn-xs" data-goto="collection">Go to Handover</button>`
                : ''}
            </div>
          `).join('')}
        </div>
      `;
    } else {
      dom.binsAlertsSummary.innerHTML = '';
    }

    // 4 Color-Coded Bin Cards
    dom.binCardsGrid.innerHTML = BIN_ORDER.map((binKey) => {
      const m = metrics[binKey];
      const fillClass = m.isCapacityAlert ? 'fill-critical' : m.meta.fillClass;

      const itemsListHtml = m.awaiting.length === 0
        ? `<div class="empty-state" style="padding:20px 10px;">
             <p>No items currently stored in ${escapeHtml(m.meta.shortName)} bin.</p>
           </div>`
        : `
          <div class="bin-items-heading">Stored Items (${m.count})</div>
          ${m.awaiting
            .slice()
            .sort((a, b) => getStorageAgeDays(b.dateAdded) - getStorageAgeDays(a.dateAdded))
            .map((item) => {
              const age = getStorageAgeDays(item.dateAdded);
              const isAged = age >= ALERT_STORAGE_DAYS;
              return `
                <div class="compact-item-row">
                  <div class="compact-item-main">
                    <div class="compact-item-title">
                      <span class="tag-pill">${escapeHtml(item.tagNumber)}</span>
                      ${escapeHtml(item.name)}
                    </div>
                    <div class="compact-item-meta">
                      <span>${escapeHtml(item.category)}</span>
                      <span>•</span>
                      <span>Added ${formatDateDisplay(item.dateAdded)}</span>
                    </div>
                  </div>
                  <div class="compact-item-right">
                    ${isAged
                      ? `<span class="alert-chip alert-chip-warn">${age}d ≥ 30d</span>`
                      : `<span class="mono" style="color:var(--text-secondary);font-size:12px;">${age}d</span>`}
                  </div>
                </div>
              `;
            }).join('')}
        `;

      return `
        <article class="bin-monitor-card ${m.meta.cardClass}">
          <div class="bin-card-head">
            <div>
              <h3 class="bin-card-title">${escapeHtml(m.meta.name)}</h3>
              <p class="bin-card-purpose">${escapeHtml(m.meta.purpose)}</p>
            </div>
            <span class="bin-badge ${m.meta.badgeClass}">${escapeHtml(m.meta.shortName)}</span>
          </div>

          <div class="bin-fill-block">
            <div class="bin-fill-stats">
              <span class="bin-fill-pct">${m.fillPercent}% Fill</span>
              <span class="bin-fill-ratio">${m.count} / ${m.capacity} items</span>
            </div>

            <div class="progress-track">
              <div class="progress-fill ${fillClass}" style="width:${m.barPercent}%"></div>
            </div>

            <div class="bin-alerts-row">
              ${m.isFull
                ? `<span class="alert-chip alert-chip-danger">ALERT: Bin Full (${m.fillPercent}%)</span>`
                : m.isCapacityAlert
                  ? `<span class="alert-chip alert-chip-danger">ALERT: ≥ 80% Capacity Reached</span>`
                  : `<span class="alert-chip alert-chip-ok">Capacity Normal (&lt; 80%)</span>`}
              ${m.hasAgedAlert
                ? `<span class="alert-chip alert-chip-warn">ALERT: ${m.agedItems.length} item${m.agedItems.length > 1 ? 's' : ''} ≥ 30 days</span>`
                : ''}
            </div>
          </div>

          <div class="bin-items-list">${itemsListHtml}</div>

          <div class="bin-card-footer">
            <button type="button" class="btn btn-ghost btn-xs" data-edit-capacity="${binKey}">
              Set Capacity (${m.capacity})
            </button>
            <button type="button" class="btn btn-secondary btn-xs" data-goto="collection" ${m.count === 0 ? 'disabled' : ''}>
              Prepare Handover →
            </button>
          </div>
        </article>
      `;
    }).join('');

    // Separate Sand Tray Isolation Tracker
    const sand = metrics.SAND_TRAY;
    dom.sandTraySection.innerHTML = `
      <article class="panel-card" style="border-color: ${sand.count > 0 ? 'rgba(239, 68, 68, 0.45)' : 'var(--border-subtle)'};">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Sand Tray Hazardous Isolation (Swollen Batteries)</h2>
            <p class="panel-subtitle">Swollen cells are never placed in the BLACK or standard bins — isolated in dry sand until specialist pickup</p>
          </div>
          <span class="bin-badge bin-badge-SAND_TRAY">${sand.count} Isolated</span>
        </div>
        <div class="panel-body">
          ${sand.count === 0
            ? buildEmptyStateHtml(
                'Sand Tray Clear',
                'No swollen batteries are currently awaiting hazardous isolation pickup.'
              )
            : `<div class="compact-list">
                ${sand.awaiting.map((item) => {
                  const age = getStorageAgeDays(item.dateAdded);
                  return `
                    <div class="compact-item-row" style="border-color: rgba(239,68,68,0.35); background: rgba(239,68,68,0.06);">
                      <div class="compact-item-main">
                        <div class="compact-item-title">
                          <span class="tag-pill">${escapeHtml(item.tagNumber)}</span>
                          ${escapeHtml(item.name)}
                          ${item.isDemo ? '<span class="demo-pill">DEMO</span>' : ''}
                        </div>
                        <div class="compact-item-meta">
                          <span>Registered ${formatDateDisplay(item.dateAdded)}</span>
                          <span>•</span>
                          <span>${escapeHtml(item.notes || 'Isolated in dry sand tray')}</span>
                        </div>
                      </div>
                      <div class="compact-item-right">
                        ${age >= ALERT_STORAGE_DAYS
                          ? `<span class="alert-chip alert-chip-danger">${age}d ≥ 30d</span>`
                          : `<span class="alert-chip alert-chip-danger">${age}d</span>`}
                        <button type="button" class="btn btn-secondary btn-xs" data-goto="collection">Hazard Pickup</button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>`}
        </div>
      </article>
    `;
  }

  function getFilteredHistoryItems() {
    const query = dom.historySearch.value.trim().toLowerCase();
    const binFilter = dom.filterBin.value;
    const statusFilter = dom.filterStatus.value;
    const catFilter = dom.filterCategory.value;
    const sortBy = dom.filterSort.value;
    const agedOnly = dom.filterAged.checked;

    const filtered = state.items.filter((item) => {
      if (binFilter !== 'ALL' && item.assignedBin !== binFilter) return false;
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (catFilter !== 'ALL' && item.category !== catFilter) return false;
      if (agedOnly && (item.status !== 'Awaiting Collection' || getStorageAgeDays(item.dateAdded) < ALERT_STORAGE_DAYS)) {
        return false;
      }
      if (query) {
        const hay = [
          item.tagNumber,
          item.name,
          item.category,
          item.assignedBin,
          item.notes,
          item.receiverName,
          CONDITION_LABELS.working[item.workingCondition],
          CONDITION_LABELS.battery[item.batteryCondition],
          CONDITION_LABELS.repair[item.repairability]
        ].join(' ').toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (sortBy === 'oldest') {
        return a.dateAdded.localeCompare(b.dateAdded) || ((a.createdAt || 0) - (b.createdAt || 0));
      }
      if (sortBy === 'age_desc') {
        return getStorageAgeDays(b.dateAdded) - getStorageAgeDays(a.dateAdded);
      }
      if (sortBy === 'tag_asc') {
        return a.tagNumber.localeCompare(b.tagNumber);
      }
      return b.dateAdded.localeCompare(a.dateAdded) || ((b.createdAt || 0) - (a.createdAt || 0));
    });

    return filtered;
  }

  function renderItemHistory() {
    const total = state.items.length;
    const filtered = getFilteredHistoryItems();

    dom.historyCount.textContent = total === filtered.length
      ? `${total} registered record${total === 1 ? '' : 's'}`
      : `Showing ${filtered.length} of ${total} records`;

    if (total === 0) {
      dom.historyTableWrapper.classList.add('is-hidden');
      dom.historyEmptyState.classList.remove('is-hidden');
      dom.historyEmptyState.innerHTML = buildEmptyStateHtml(
        'No Registered E-Waste Records',
        'Start by classifying and registering an item in Smart Sort & Register, or reset the sample demo dataset.',
        'Sort & Register Item',
        'sort-register'
      );
      return;
    }

    if (filtered.length === 0) {
      dom.historyTableWrapper.classList.add('is-hidden');
      dom.historyEmptyState.classList.remove('is-hidden');
      dom.historyEmptyState.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
          </div>
          <h3>No Matching Records</h3>
          <p>No e-waste items match your current search or filter criteria.</p>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-empty-clear-filters">Clear All Filters</button>
        </div>
      `;
      return;
    }

    dom.historyTableWrapper.classList.remove('is-hidden');
    dom.historyEmptyState.classList.add('is-hidden');

    dom.historyTbody.innerHTML = filtered.map((item) => {
      const bin = BIN_META[item.assignedBin] || BIN_META.BLUE;
      const age = getStorageAgeDays(item.dateAdded);
      const isAwaiting = item.status === 'Awaiting Collection';
      const isAged = isAwaiting && age >= ALERT_STORAGE_DAYS;

      const workingLabel = CONDITION_LABELS.working[item.workingCondition] || item.workingCondition;
      const batteryLabel = CONDITION_LABELS.battery[item.batteryCondition] || item.batteryCondition;
      const repairLabel = CONDITION_LABELS.repair[item.repairability] || item.repairability;

      const wipeNote = item.assignedBin === 'GREEN'
        ? (item.dataWiped ? ' · Data Wiped ✓' : ' · Wipe Pending')
        : '';

      const statusHtml = isAwaiting
        ? `<span class="status-badge status-awaiting">Awaiting Collection</span>`
        : `<span class="status-badge status-collected">Collected</span>
           <div class="item-cell-sub">${escapeHtml(formatDateDisplay(item.handoverDate))} · ${escapeHtml(item.receiverName || '')}</div>`;

      return `
        <tr class="${isAged ? 'row-aged' : ''}">
          <td>
            <span class="tag-pill">${escapeHtml(item.tagNumber)}</span>
            ${item.isDemo ? '<div style="margin-top:4px;"><span class="demo-pill">DEMO</span></div>' : ''}
          </td>
          <td>
            <div class="item-cell-name">${escapeHtml(item.name)}</div>
            <div class="item-cell-sub">${escapeHtml(item.category)}${escapeHtml(wipeNote)}</div>
          </td>
          <td>
            <div>${escapeHtml(workingLabel)} · ${escapeHtml(batteryLabel)}</div>
            <div class="item-cell-sub">Repairability: ${escapeHtml(repairLabel)}${item.notes ? ` · ${escapeHtml(item.notes)}` : ''}</div>
          </td>
          <td><span class="bin-badge ${bin.badgeClass}">${escapeHtml(bin.name)}</span></td>
          <td>
            <div>${formatDateDisplay(item.dateAdded)}</div>
            <div class="item-cell-sub">
              ${isAwaiting
                ? (isAged ? `<span class="alert-chip alert-chip-warn">${age}d ≥ 30d Alert</span>` : `${age} day${age === 1 ? '' : 's'} stored`)
                : 'Handed over'}
            </div>
          </td>
          <td>${statusHtml}</td>
          <td class="text-right">
            <div class="table-actions">
              <button type="button" class="btn btn-secondary btn-xs" data-action="edit" data-id="${escapeHtml(item.id)}">Edit</button>
              <button type="button" class="btn btn-danger-ghost btn-xs" data-action="delete" data-id="${escapeHtml(item.id)}">Delete</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderCollectionManagement(metrics) {
    const streams = [...BIN_ORDER, 'SAND_TRAY'];

    // Sort active bins so hazards and >=80% / >=30d priority bins appear first
    streams.sort((a, b) => {
      const ma = metrics[a];
      const mb = metrics[b];
      const score = (k, m) => {
        if (m.count === 0) return 0;
        if (k === 'SAND_TRAY') return 5;
        if (m.isCapacityAlert && m.hasAgedAlert) return 4;
        if (m.isCapacityAlert) return 3;
        if (m.hasAgedAlert) return 2;
        return 1;
      };
      return score(b, mb) - score(a, ma);
    });

    dom.collectionBinsGrid.innerHTML = streams.map((key) => {
      const m = metrics[key];
      const isSand = key === 'SAND_TRAY';
      const hasItems = m.count > 0;
      const isPriority = !isSand && (m.isCapacityAlert || m.hasAgedAlert);
      const isHazard = isSand && hasItems;

      let statusTag = '<span class="tag-pill">Empty Bin</span>';
      if (isHazard) {
        statusTag = '<span class="alert-chip alert-chip-danger">Hazard Pickup Required</span>';
      } else if (isPriority) {
        statusTag = '<span class="alert-chip alert-chip-warn">Ready · Alert Active</span>';
      } else if (hasItems) {
        statusTag = '<span class="alert-chip alert-chip-ok">Ready for Handover</span>';
      }

      const tagsPreview = hasItems
        ? `<div class="collection-tags-wrap">
             ${m.awaiting.slice(0, 8).map((i) => `<span class="tag-pill">${escapeHtml(i.tagNumber)}</span>`).join('')}
             ${m.count > 8 ? `<span class="tag-pill">+${m.count - 8} more</span>` : ''}
           </div>`
        : `<p style="margin:0;font-size:12.5px;color:var(--text-muted);">No items currently awaiting collection in this stream.</p>`;

      return `
        <article class="collection-bin-card ${isPriority ? 'is-priority' : ''} ${isHazard ? 'is-hazard' : ''}">
          <div class="collection-card-top">
            <div>
              <span class="bin-badge ${m.meta.badgeClass}">${escapeHtml(m.meta.name)}</span>
              <div style="margin-top:8px;font-size:15px;font-weight:700;">
                ${m.count} item${m.count === 1 ? '' : 's'} awaiting handover
                ${!isSand ? `<span style="font-size:12.5px;font-weight:500;color:var(--text-secondary);">(${m.fillPercent}% of ${m.capacity})</span>` : ''}
              </div>
            </div>
            ${statusTag}
          </div>

          ${tagsPreview}

          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-top:8px;border-top:1px solid var(--border-subtle);">
            <span style="font-size:11.5px;color:var(--text-secondary);">
              ${hasItems ? 'Receiver verification required before release' : 'Waiting for sorted items'}
            </span>
            <button type="button" class="btn btn-primary btn-sm" data-open-handover="${key}" ${hasItems ? '' : 'disabled'}>
              Verify Receiver &amp; Handover
            </button>
          </div>
        </article>
      `;
    }).join('');

    // Handover History Log
    const count = state.handovers.length;
    dom.handoverCountLabel.textContent = `${count} completed handover record${count === 1 ? '' : 's'}`;

    if (count === 0) {
      dom.handoverLogBody.innerHTML = buildEmptyStateHtml(
        'No Completed Handovers Yet',
        'Complete manual receiver verification on any active bin above to log a handover.'
      );
      return;
    }

    dom.handoverLogBody.innerHTML = `
      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>Handover ID</th>
              <th>Stream</th>
              <th>Items Handed Over</th>
              <th>Verified Receiver</th>
              <th>Handover Date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${state.handovers.map((h) => {
              const bin = BIN_META[h.bin] || BIN_META.BLUE;
              return `
                <tr>
                  <td>
                    <span class="tag-pill">${escapeHtml(h.handoverId)}</span>
                    ${h.isDemo ? '<span class="demo-pill" style="margin-left:4px;">DEMO</span>' : ''}
                  </td>
                  <td><span class="bin-badge ${bin.badgeClass}">${escapeHtml(bin.shortName)}</span></td>
                  <td>
                    <div class="item-cell-name">${h.itemCount} item${h.itemCount === 1 ? '' : 's'}</div>
                    <div class="item-cell-sub mono">${escapeHtml((h.tagNumbers || []).join(', '))}</div>
                  </td>
                  <td>
                    <div class="item-cell-name">${escapeHtml(h.receiverName)}</div>
                    <div class="item-cell-sub">ID: ${escapeHtml(h.receiverId)} · ${escapeHtml(h.verificationMethod)}</div>
                  </td>
                  <td>${formatDateDisplay(h.handoverDate)}</td>
                  <td><span class="status-badge status-collected">${escapeHtml(h.status)}</span></td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function buildEmptyStateHtml(title, message, ctaLabel, ctaView) {
    return `
      <div class="empty-state">
        <div class="empty-state-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="4" width="18" height="16" rx="2"/>
            <path d="M3 10h18"/>
          </svg>
        </div>
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(message)}</p>
        ${ctaLabel && ctaView
          ? `<button type="button" class="btn btn-primary btn-sm" data-goto="${escapeHtml(ctaView)}">${escapeHtml(ctaLabel)}</button>`
          : ''}
      </div>
    `;
  }

  /* ========================================================================
     8. FORM VALIDATION & CRUD HANDLERS
     ======================================================================== */
  function clearFormErrors(pairs) {
    pairs.forEach(([inputEl, errId]) => {
      if (inputEl) inputEl.classList.remove('is-invalid');
      const errEl = document.getElementById(errId);
      if (errEl) errEl.textContent = '';
    });
  }

  function setFieldError(inputEl, errId, message) {
    if (inputEl) inputEl.classList.add('is-invalid');
    const errEl = document.getElementById(errId);
    if (errEl) errEl.textContent = message;
  }

  /**
   * Validates the Smart E-Waste Sorting & Registration form.
   */
  function validateSortingForm() {
    clearFormErrors([
      [dom.itemName, 'err-item-name'],
      [dom.itemCategory, 'err-item-category'],
      [dom.workingCondition, 'err-working-condition'],
      [dom.batteryCondition, 'err-battery-condition'],
      [dom.repairability, 'err-repairability'],
      [dom.itemDate, 'err-item-date']
    ]);

    let firstInvalid = null;
    const name = dom.itemName.value.trim();
    const category = dom.itemCategory.value;
    const working = dom.workingCondition.value;
    const battery = dom.batteryCondition.value;
    const repair = dom.repairability.value;
    const dateVal = dom.itemDate.value;

    const mark = (el, id, msg) => {
      setFieldError(el, id, msg);
      if (!firstInvalid) firstInvalid = el;
    };

    if (name.length < 2) {
      mark(dom.itemName, 'err-item-name', 'Enter an item name (at least 2 characters).');
    }
    if (!category) {
      mark(dom.itemCategory, 'err-item-category', 'Select an item category.');
    }
    if (!working) {
      mark(dom.workingCondition, 'err-working-condition', 'Select working condition.');
    }
    if (!battery) {
      mark(dom.batteryCondition, 'err-battery-condition', 'Select battery condition.');
    } else if (category === 'Loose Battery' && battery === 'none') {
      mark(dom.batteryCondition, 'err-battery-condition', 'A Loose Battery cannot have "No Battery" selected.');
    }

    if (!repair) {
      mark(dom.repairability, 'err-repairability', 'Select repairability status.');
    } else if (
      working !== 'working' &&
      battery !== 'swollen' &&
      battery !== 'loose_damaged' &&
      category !== 'Loose Battery' &&
      repair === 'na'
    ) {
      mark(dom.repairability, 'err-repairability', 'Select Repairable or Non-Repairable for non-working electronics.');
    }

    if (!parseLocalDate(dateVal)) {
      mark(dom.itemDate, 'err-item-date', 'Enter a valid registration date.');
    } else if (dateVal > getTodayISO()) {
      mark(dom.itemDate, 'err-item-date', 'Registration date cannot be in the future.');
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return false;
    }
    return true;
  }

  function handleRegisterSubmit(event) {
    event.preventDefault();
    if (!validateSortingForm()) return;

    const payload = {
      name: dom.itemName.value.trim(),
      category: dom.itemCategory.value,
      workingCondition: dom.workingCondition.value,
      batteryCondition: dom.batteryCondition.value,
      repairability: dom.repairability.value,
      dateAdded: dom.itemDate.value,
      notes: dom.itemNotes.value.trim()
    };

    const decision = evaluateSortingRules(payload);
    if (!decision.complete || !decision.assignedBin) {
      showToast('Validation Error', 'Please complete all condition fields before registering.', 'error');
      return;
    }

    const tagNumber = generateNextTagNumber(false);
    const newItem = {
      id: createUniqueId('item'),
      tagNumber,
      name: payload.name,
      category: payload.category,
      workingCondition: payload.workingCondition,
      batteryCondition: payload.batteryCondition,
      repairability: payload.repairability,
      assignedBin: decision.assignedBin,
      sortingReason: decision.reason,
      dataWiped: decision.assignedBin === 'GREEN' ? Boolean(dom.itemDataWiped.checked) : false,
      notes: payload.notes,
      dateAdded: payload.dateAdded,
      createdAt: Date.now(),
      status: 'Awaiting Collection',
      handoverId: null,
      handoverDate: null,
      receiverName: null,
      receiverId: null,
      isDemo: false
    };

    state.items.push(newItem);
    saveState();

    const bin = BIN_META[newItem.assignedBin];
    dom.regSuccessCard.classList.remove('is-hidden');
    dom.regSuccessCard.innerHTML = `
      <h3>Item Registered Successfully</h3>
      <p>
        Tag <span class="tag-pill">${escapeHtml(tagNumber)}</span> assigned to
        <span class="bin-badge ${bin.badgeClass}">${escapeHtml(bin.name)}</span>
        on ${formatDateDisplay(newItem.dateAdded)}.
      </p>
      <div class="header-actions">
        <button type="button" class="btn btn-secondary btn-xs" data-goto="history">View in Item History</button>
        <button type="button" class="btn btn-ghost btn-xs" data-goto="bins">Check Bin Capacity</button>
      </div>
    `;

    resetSortingForm(false);
    renderAll();

    // Check if registration triggered an 80% bin alert or sand tray warning
    const metrics = computeBinMetrics();
    if (newItem.assignedBin === 'SAND_TRAY') {
      showToast('Swollen Battery Isolated', `${tagNumber} logged into Sand Tray Isolation. Follow thermal safety rules.`, 'warning');
    } else if (metrics[newItem.assignedBin] && metrics[newItem.assignedBin].isCapacityAlert) {
      showToast('Item Registered · 80% Bin Alert', `${tagNumber} saved. ${bin.shortName} bin is now at ${metrics[newItem.assignedBin].fillPercent}% capacity!`, 'warning');
    } else {
      showToast('Item Registered', `${tagNumber} (${newItem.name}) routed to ${bin.shortName} bin.`, 'success');
    }
  }

  function resetSortingForm(hideSuccess = true) {
    dom.sortForm.reset();
    dom.itemDate.value = getTodayISO();
    clearFormErrors([
      [dom.itemName, 'err-item-name'],
      [dom.itemCategory, 'err-item-category'],
      [dom.workingCondition, 'err-working-condition'],
      [dom.batteryCondition, 'err-battery-condition'],
      [dom.repairability, 'err-repairability'],
      [dom.itemDate, 'err-item-date']
    ]);
    if (hideSuccess) {
      dom.regSuccessCard.classList.add('is-hidden');
    }
    renderSortingPreview();
  }

  /* ========================================================================
     9. EDIT & DELETE ITEM MODAL HANDLERS
     ======================================================================== */
  function openEditModal(itemId) {
    const item = state.items.find((i) => i.id === itemId);
    if (!item) return;

    clearFormErrors([
      [dom.editItemName, 'err-edit-name'],
      [dom.editBattery, 'err-edit-battery'],
      [dom.editRepair, 'err-edit-repairability'],
      [dom.editDate, 'err-edit-date']
    ]);

    dom.editItemId.value = item.id;
    dom.editModalTag.textContent = `Tag: ${item.tagNumber} · Status: ${item.status}`;
    dom.editItemName.value = item.name;
    dom.editItemCategory.value = item.category;
    dom.editWorking.value = item.workingCondition;
    dom.editBattery.value = item.batteryCondition;
    dom.editRepair.value = item.repairability;
    dom.editDate.value = item.dateAdded;
    dom.editAssignedBin.value = item.assignedBin;
    dom.editNotes.value = item.notes || '';
    dom.editDataWiped.checked = Boolean(item.dataWiped);

    updateEditRulePreview();
    openModal(dom.editModal);
    dom.editItemName.focus();
  }

  function updateEditRulePreview() {
    const decision = evaluateSortingRules({
      category: dom.editItemCategory.value,
      workingCondition: dom.editWorking.value,
      batteryCondition: dom.editBattery.value,
      repairability: dom.editRepair.value
    });

    if (dom.editAssignedBin.value === 'GREEN') {
      dom.editDataWipedGroup.classList.remove('is-hidden');
    } else {
      dom.editDataWipedGroup.classList.add('is-hidden');
    }

    if (!decision.complete) {
      dom.editRulePreview.innerHTML = `<span>Select valid conditions to see rule recommendation.</span>`;
      return;
    }

    const bin = BIN_META[decision.assignedBin];
    const matchesCurrent = dom.editAssignedBin.value === decision.assignedBin;
    dom.editRulePreview.innerHTML = `
      <div>
        <strong>Rule Recommendation:</strong>
        <span class="bin-badge ${bin.badgeClass}" style="margin-left:6px;">${escapeHtml(bin.name)}</span>
      </div>
      ${!matchesCurrent
        ? `<button type="button" class="btn btn-secondary btn-xs" id="btn-apply-edit-bin" data-bin="${bin.key}">Apply Recommended Bin</button>`
        : `<span style="color:var(--emerald-400);font-size:12px;">Matches selected bin</span>`}
    `;
  }

  function handleEditSubmit(event) {
    event.preventDefault();
    clearFormErrors([
      [dom.editItemName, 'err-edit-name'],
      [dom.editBattery, 'err-edit-battery'],
      [dom.editRepair, 'err-edit-repairability'],
      [dom.editDate, 'err-edit-date']
    ]);

    const name = dom.editItemName.value.trim();
    const category = dom.editItemCategory.value;
    const working = dom.editWorking.value;
    const battery = dom.editBattery.value;
    const repair = dom.editRepair.value;
    const dateVal = dom.editDate.value;

    let valid = true;
    if (name.length < 2) {
      setFieldError(dom.editItemName, 'err-edit-name', 'Item name must be at least 2 characters.');
      valid = false;
    }
    if (category === 'Loose Battery' && battery === 'none') {
      setFieldError(dom.editBattery, 'err-edit-battery', 'Loose Battery cannot have "No Battery" selected.');
      valid = false;
    }
    if (
      working !== 'working' &&
      battery !== 'swollen' &&
      battery !== 'loose_damaged' &&
      category !== 'Loose Battery' &&
      repair === 'na'
    ) {
      setFieldError(dom.editRepair, 'err-edit-repairability', 'Select Repairable or Non-Repairable.');
      valid = false;
    }
    if (!parseLocalDate(dateVal)) {
      setFieldError(dom.editDate, 'err-edit-date', 'Enter a valid date.');
      valid = false;
    } else if (dateVal > getTodayISO()) {
      setFieldError(dom.editDate, 'err-edit-date', 'Date cannot be in the future.');
      valid = false;
    }

    if (!valid) return;

    const idx = state.items.findIndex((i) => i.id === dom.editItemId.value);
    if (idx === -1) return;

    const decision = evaluateSortingRules({
      category,
      workingCondition: working,
      batteryCondition: battery,
      repairability: repair
    });

    const prev = state.items[idx];
    const assignedBin = dom.editAssignedBin.value;

    state.items[idx] = {
      ...prev,
      name,
      category,
      workingCondition: working,
      batteryCondition: battery,
      repairability: repair,
      dateAdded: dateVal,
      assignedBin,
      sortingReason: decision.complete ? decision.reason : prev.sortingReason,
      notes: dom.editNotes.value.trim(),
      dataWiped: assignedBin === 'GREEN' ? Boolean(dom.editDataWiped.checked) : false
    };

    saveState();
    closeModal(dom.editModal);
    renderAll();
    showToast('Record Updated', `Saved changes for ${prev.tagNumber}.`, 'success');
  }

  function requestDeleteItem(itemId) {
    const item = state.items.find((i) => i.id === itemId);
    if (!item) return;

    openConfirmModal(
      'Delete Item Record',
      `Permanently remove ${item.tagNumber} (${item.name}) from local storage? This cannot be undone.`,
      'Delete Record',
      () => {
        state.items = state.items.filter((i) => i.id !== itemId);
        saveState();
        renderAll();
        showToast('Record Deleted', `${item.tagNumber} was removed.`, 'success');
      }
    );
  }

  /* ========================================================================
     10. HANDOVER & MANUAL RECEIVER VERIFICATION
     ======================================================================== */
  function openHandoverModal(binKey) {
    const metrics = computeBinMetrics();
    const binMetric = metrics[binKey];
    if (!binMetric || binMetric.count === 0) return;

    clearFormErrors([
      [dom.receiverName, 'err-receiver-name'],
      [dom.receiverId, 'err-receiver-id'],
      [dom.handoverDate, 'err-handover-date'],
      [null, 'err-verify-checks']
    ]);

    dom.handoverBinKey.value = binKey;
    dom.handoverModalSubtitle.textContent = `${binMetric.meta.name} · ${binMetric.count} item${binMetric.count === 1 ? '' : 's'} queued`;

    // Strictly reset verification inputs & checkboxes (NEVER pre-checked or auto-verified)
    dom.receiverName.value = '';
    dom.receiverId.value = '';
    dom.handoverDate.value = getTodayISO();
    dom.handoverNotes.value = '';
    dom.verifyIdChecked.checked = false;
    dom.verifyManifestSigned.checked = false;

    dom.handoverItemsPreview.innerHTML = `
      <div style="font-weight:700;margin-bottom:6px;color:var(--text-secondary);">
        Items Included in This Handover (${binMetric.count}):
      </div>
      <div class="compact-list">
        ${binMetric.awaiting.map((i) => `
          <div style="display:flex;justify-content:space-between;gap:8px;">
            <span><span class="tag-pill">${escapeHtml(i.tagNumber)}</span> ${escapeHtml(i.name)}</span>
            <span style="color:var(--text-muted);">${getStorageAgeDays(i.dateAdded)}d</span>
          </div>
        `).join('')}
      </div>
    `;

    updateVerificationStatusBanner();
    openModal(dom.handoverModal);
    dom.receiverName.focus();
  }

  function updateVerificationStatusBanner() {
    const hasName = dom.receiverName.value.trim().length >= 2;
    const hasId = dom.receiverId.value.trim().length >= 2;
    const hasDate = Boolean(parseLocalDate(dom.handoverDate.value));
    const bothChecked = dom.verifyIdChecked.checked && dom.verifyManifestSigned.checked;

    if (hasName && hasId && hasDate && bothChecked) {
      dom.handoverStatusBox.classList.add('is-ready');
      dom.handoverStatusBox.innerHTML = `
        <span class="status-dot"></span>
        <span>Receiver Verification Status: <strong>Manually Confirmed by Operator</strong> (Ready to record handover)</span>
      `;
    } else {
      dom.handoverStatusBox.classList.remove('is-ready');
      dom.handoverStatusBox.innerHTML = `
        <span class="status-dot"></span>
        <span>Receiver Verification Status: <strong>Pending Manual Operator Verification</strong></span>
      `;
    }
  }

  function handleHandoverSubmit(event) {
    event.preventDefault();
    clearFormErrors([
      [dom.receiverName, 'err-receiver-name'],
      [dom.receiverId, 'err-receiver-id'],
      [dom.handoverDate, 'err-handover-date'],
      [null, 'err-verify-checks']
    ]);

    const binKey = dom.handoverBinKey.value;
    const receiverName = dom.receiverName.value.trim();
    const receiverId = dom.receiverId.value.trim();
    const handoverDate = dom.handoverDate.value;
    const handoverNotes = dom.handoverNotes.value.trim();

    let valid = true;
    if (receiverName.length < 2) {
      setFieldError(dom.receiverName, 'err-receiver-name', 'Enter the authorized receiver or facility name.');
      valid = false;
    }
    if (receiverId.length < 2) {
      setFieldError(dom.receiverId, 'err-receiver-id', 'Enter the receiver license, badge ID, or manifest reference.');
      valid = false;
    }
    if (!parseLocalDate(handoverDate)) {
      setFieldError(dom.handoverDate, 'err-handover-date', 'Enter a valid handover date.');
      valid = false;
    } else if (handoverDate > getTodayISO()) {
      setFieldError(dom.handoverDate, 'err-handover-date', 'Handover date cannot be in the future.');
      valid = false;
    }

    if (!dom.verifyIdChecked.checked || !dom.verifyManifestSigned.checked) {
      setFieldError(null, 'err-verify-checks', 'Both manual receiver verification checks must be confirmed before handover.');
      valid = false;
    }

    if (!valid) {
      updateVerificationStatusBanner();
      return;
    }

    const itemsToRelease = state.items.filter(
      (i) => i.assignedBin === binKey && i.status === 'Awaiting Collection'
    );
    if (itemsToRelease.length === 0) {
      closeModal(dom.handoverModal);
      showToast('Nothing to Hand Over', 'No awaiting items were found in that bin.', 'warning');
      return;
    }

    const handoverId = generateNextHandoverId();
    const tagNumbers = itemsToRelease.map((i) => i.tagNumber);

    state.items = state.items.map((item) => {
      if (item.assignedBin === binKey && item.status === 'Awaiting Collection') {
        return {
          ...item,
          status: 'Collected',
          handoverId,
          handoverDate,
          receiverName,
          receiverId
        };
      }
      return item;
    });

    state.handovers.unshift({
      handoverId,
      bin: binKey,
      itemCount: itemsToRelease.length,
      tagNumbers,
      receiverName,
      receiverId,
      handoverDate,
      notes: handoverNotes,
      verificationMethod: 'Manually verified by operator (ID & signed manifest)',
      status: 'Completed',
      isDemo: false
    });

    saveState();
    closeModal(dom.handoverModal);
    renderAll();
    showToast(
      'Handover Completed',
      `${handoverId}: Released ${itemsToRelease.length} item(s) from ${BIN_META[binKey].shortName} to ${receiverName}.`,
      'success'
    );
  }

  /* ========================================================================
     11. BIN CAPACITY, CSV EXPORT & DEMO RESET
     ======================================================================== */
  function openCapacityModal(binKey) {
    if (!BIN_META[binKey]) return;
    clearFormErrors([[dom.capacityValue, 'err-capacity-value']]);
    dom.capacityBinKey.value = binKey;
    dom.capacitySubtitle.textContent = `${BIN_META[binKey].name} · 80% alert triggers automatically`;
    dom.capacityValue.value = String(state.capacities[binKey] || 10);
    openModal(dom.capacityModal);
    dom.capacityValue.focus();
  }

  function handleCapacitySubmit(event) {
    event.preventDefault();
    clearFormErrors([[dom.capacityValue, 'err-capacity-value']]);
    const binKey = dom.capacityBinKey.value;
    const val = parseInt(dom.capacityValue.value, 10);

    if (!Number.isFinite(val) || val < 1 || val > 500) {
      setFieldError(dom.capacityValue, 'err-capacity-value', 'Enter a whole number between 1 and 500.');
      return;
    }

    state.capacities[binKey] = val;
    saveState();
    closeModal(dom.capacityModal);
    renderAll();
    showToast('Capacity Updated', `${BIN_META[binKey].shortName} bin capacity set to ${val} items.`, 'success');
  }

  /**
   * Sanitizes and quotes a single CSV field per RFC-4180 + formula safety.
   */
  function csvCell(value) {
    let str = value === null || value === undefined ? '' : String(value);
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    return `"${str.replace(/"/g, '""')}"`;
  }

  /**
   * Exports all registered items in localStorage as a Windows-Excel-friendly CSV.
   */
  function exportRecordsToCSV() {
    if (state.items.length === 0) {
      showToast('No Records to Export', 'Register at least one e-waste item before exporting CSV.', 'warning');
      return;
    }

    const headers = [
      'Tag Number',
      'Item Name',
      'Category',
      'Working Condition',
      'Battery Condition',
      'Repairability',
      'Assigned Stream',
      'Sorting Reason',
      'Data Wiped',
      'Registered Date',
      'Storage Age (Days)',
      'Status',
      'Handover ID',
      'Handover Date',
      'Receiver Name',
      'Receiver ID',
      'Notes',
      'Demo Record'
    ];

    const rows = state.items.map((item) => [
      item.tagNumber,
      item.name,
      item.category,
      CONDITION_LABELS.working[item.workingCondition] || item.workingCondition,
      CONDITION_LABELS.battery[item.batteryCondition] || item.batteryCondition,
      CONDITION_LABELS.repair[item.repairability] || item.repairability,
      BIN_META[item.assignedBin] ? BIN_META[item.assignedBin].name : item.assignedBin,
      item.sortingReason || '',
      item.assignedBin === 'GREEN' ? (item.dataWiped ? 'Yes' : 'Pending') : 'N/A',
      item.dateAdded,
      item.status === 'Awaiting Collection' ? getStorageAgeDays(item.dateAdded) : 'Handed Over',
      item.status,
      item.handoverId || '',
      item.handoverDate || '',
      item.receiverName || '',
      item.receiverId || '',
      item.notes || '',
      item.isDemo ? 'Yes (Demo)' : 'No'
    ]);

    const csvContent = '\uFEFF' + [headers, ...rows]
      .map((row) => row.map(csvCell).join(','))
      .join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ewaste-records-${getTodayISO()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast('CSV Exported', `Downloaded ${state.items.length} e-waste record(s).`, 'success');
  }

  function requestResetDemoData() {
    openConfirmModal(
      'Reset Demo Data',
      'Replace current browser localStorage data with the clearly labelled sample Demo Dataset? Any custom items or handovers you created will be overwritten.',
      'Reset Demo Data',
      () => {
        state = buildDemoState();
        saveState();
        resetSortingForm(true);
        renderAll();
        showToast('Demo Data Restored', 'Loaded labelled sample e-waste records into localStorage.', 'success');
      }
    );
  }

  function requestClearAllData() {
    openConfirmModal(
      'Clear All Records',
      'Delete all registered items and handover logs from localStorage? All views will reset to clean empty states while keeping bin capacity settings.',
      'Clear All Data',
      () => {
        state = {
          version: 1,
          isDemoSeeded: false,
          nextTagSeq: 1,
          nextHandoverSeq: 1,
          capacities: { ...state.capacities },
          items: [],
          handovers: []
        };
        saveState();
        resetSortingForm(true);
        renderAll();
        showToast('All Data Cleared', 'localStorage records cleared cleanly.', 'success');
      }
    );
  }

  /* ========================================================================
     12. NAVIGATION, MODALS & TOASTS
     ======================================================================== */
  function switchView(viewName) {
    if (!VIEW_HEADERS[viewName]) return;
    currentView = viewName;

    document.querySelectorAll('.view-section').forEach((sec) => {
      sec.classList.toggle('is-active', sec.id === `view-${viewName}`);
    });

    document.querySelectorAll('.sidebar-nav .nav-item').forEach((btn) => {
      const active = btn.dataset.view === viewName;
      btn.classList.toggle('is-active', active);
      if (active) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });

    dom.pageTitle.textContent = VIEW_HEADERS[viewName].title;
    dom.pageSubtitle.textContent = VIEW_HEADERS[viewName].subtitle;

    closeMobileSidebar();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openMobileSidebar() {
    dom.sidebar.classList.add('is-open');
    dom.sidebarBackdrop.classList.add('is-open');
    document.getElementById('btn-mobile-menu').setAttribute('aria-expanded', 'true');
  }

  function closeMobileSidebar() {
    dom.sidebar.classList.remove('is-open');
    dom.sidebarBackdrop.classList.remove('is-open');
    document.getElementById('btn-mobile-menu').setAttribute('aria-expanded', 'false');
  }

  function openModal(modalEl) {
    modalEl.classList.remove('is-hidden');
  }

  function closeModal(modalEl) {
    modalEl.classList.add('is-hidden');
  }

  function openConfirmModal(title, message, proceedLabel, onConfirm) {
    dom.confirmTitle.textContent = title;
    dom.confirmMsg.textContent = message;
    dom.btnConfirmProceed.textContent = proceedLabel || 'Confirm';
    pendingConfirmAction = onConfirm;
    openModal(dom.confirmModal);
    dom.btnConfirmProceed.focus();
  }

  function showToast(title, message, type = 'success') {
    while (dom.toastContainer.children.length >= 3) {
      dom.toastContainer.removeChild(dom.toastContainer.firstElementChild);
    }
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'toast-error' : type === 'warning' ? 'toast-warning' : ''}`;
    toast.innerHTML = `
      <div>
        <div class="toast-title">${escapeHtml(title)}</div>
        <div class="toast-msg">${escapeHtml(message)}</div>
      </div>
      <button type="button" class="toast-close" aria-label="Dismiss notification">&times;</button>
    `;

    const closeBtn = toast.querySelector('.toast-close');
    const remove = () => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    };
    closeBtn.addEventListener('click', remove);
    dom.toastContainer.appendChild(toast);

    window.setTimeout(remove, 4800);
  }

  /* ========================================================================
     13. EVENT WIRING & INITIALIZATION
     ======================================================================== */
  function bindEvents() {
    // Sidebar navigation buttons
    document.querySelectorAll('.sidebar-nav .nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    // Mobile drawer
    document.getElementById('btn-mobile-menu').addEventListener('click', openMobileSidebar);
    document.getElementById('btn-close-sidebar').addEventListener('click', closeMobileSidebar);
    dom.sidebarBackdrop.addEventListener('click', closeMobileSidebar);

    // Quick register & global actions
    document.getElementById('btn-quick-register').addEventListener('click', () => {
      switchView('sort-register');
      dom.itemName.focus();
    });
    document.getElementById('btn-export-csv').addEventListener('click', exportRecordsToCSV);
    document.getElementById('btn-topbar-csv').addEventListener('click', exportRecordsToCSV);
    document.getElementById('btn-history-export').addEventListener('click', exportRecordsToCSV);
    document.getElementById('btn-reset-demo').addEventListener('click', requestResetDemoData);
    document.getElementById('btn-clear-all').addEventListener('click', requestClearAllData);

    // Smart Sorting form live updates, error clearing & submit
    dom.itemName.addEventListener('input', () => clearFormErrors([[dom.itemName, 'err-item-name']]));
    dom.itemDate.addEventListener('change', () => clearFormErrors([[dom.itemDate, 'err-item-date']]));
    [
      [dom.itemCategory, 'err-item-category'],
      [dom.workingCondition, 'err-working-condition'],
      [dom.batteryCondition, 'err-battery-condition'],
      [dom.repairability, 'err-repairability']
    ].forEach(([el, errId]) => {
      el.addEventListener('change', () => {
        clearFormErrors([[el, errId]]);
        if (el === dom.workingCondition && dom.workingCondition.value === 'working' && !dom.repairability.value) {
          dom.repairability.value = 'na';
          clearFormErrors([[dom.repairability, 'err-repairability']]);
        }
        renderSortingPreview();
      });
    });

    dom.sortForm.addEventListener('submit', handleRegisterSubmit);
    document.getElementById('btn-reset-form').addEventListener('click', () => resetSortingForm(true));

    // Item History search & filters
    dom.historySearch.addEventListener('input', renderItemHistory);
    dom.filterBin.addEventListener('change', renderItemHistory);
    dom.filterStatus.addEventListener('change', renderItemHistory);
    dom.filterCategory.addEventListener('change', renderItemHistory);
    dom.filterSort.addEventListener('change', renderItemHistory);
    dom.filterAged.addEventListener('change', renderItemHistory);

    const clearHistoryFilters = () => {
      dom.historySearch.value = '';
      dom.filterBin.value = 'ALL';
      dom.filterStatus.value = 'ALL';
      dom.filterCategory.value = 'ALL';
      dom.filterSort.value = 'newest';
      dom.filterAged.checked = false;
      renderItemHistory();
    };
    document.getElementById('btn-clear-filters').addEventListener('click', clearHistoryFilters);

    // Delegated clicks inside main content (data-goto, edit, delete, capacity, handover, clear filters)
    document.addEventListener('click', (e) => {
      const gotoBtn = e.target.closest('[data-goto]');
      if (gotoBtn) {
        switchView(gotoBtn.dataset.goto);
        return;
      }

      const editBtn = e.target.closest('[data-action="edit"]');
      if (editBtn) {
        openEditModal(editBtn.dataset.id);
        return;
      }

      const deleteBtn = e.target.closest('[data-action="delete"]');
      if (deleteBtn) {
        requestDeleteItem(deleteBtn.dataset.id);
        return;
      }

      const capBtn = e.target.closest('[data-edit-capacity]');
      if (capBtn) {
        openCapacityModal(capBtn.dataset.editCapacity);
        return;
      }

      const handoverBtn = e.target.closest('[data-open-handover]');
      if (handoverBtn) {
        openHandoverModal(handoverBtn.dataset.openHandover);
        return;
      }

      if (e.target.id === 'btn-empty-clear-filters') {
        clearHistoryFilters();
        return;
      }

      if (e.target.id === 'btn-apply-edit-bin') {
        dom.editAssignedBin.value = e.target.dataset.bin;
        updateEditRulePreview();
        return;
      }

      const closeModalBtn = e.target.closest('[data-close-modal]');
      if (closeModalBtn) {
        const modal = document.getElementById(closeModalBtn.dataset.closeModal);
        if (modal) closeModal(modal);
      }
    });

    // Close modal when clicking backdrop
    [dom.editModal, dom.handoverModal, dom.capacityModal, dom.confirmModal].forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal(modal);
      });
    });

    // Escape closes active modal or mobile drawer
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      [dom.confirmModal, dom.capacityModal, dom.handoverModal, dom.editModal].forEach((m) => {
        if (!m.classList.contains('is-hidden')) closeModal(m);
      });
      closeMobileSidebar();
    });

    // Edit Modal events
    [dom.editItemCategory, dom.editWorking, dom.editBattery, dom.editRepair, dom.editAssignedBin].forEach((el) => {
      el.addEventListener('change', updateEditRulePreview);
    });
    dom.editForm.addEventListener('submit', handleEditSubmit);

    // Handover Modal live verification feedback & submit
    [dom.receiverName, dom.receiverId, dom.handoverDate].forEach((el) => {
      el.addEventListener('input', updateVerificationStatusBanner);
    });
    [dom.verifyIdChecked, dom.verifyManifestSigned].forEach((el) => {
      el.addEventListener('change', updateVerificationStatusBanner);
    });
    dom.handoverForm.addEventListener('submit', handleHandoverSubmit);

    // Capacity form submit
    dom.capacityForm.addEventListener('submit', handleCapacitySubmit);

    // Confirm proceed
    dom.btnConfirmProceed.addEventListener('click', () => {
      closeModal(dom.confirmModal);
      if (typeof pendingConfirmAction === 'function') {
        const fn = pendingConfirmAction;
        pendingConfirmAction = null;
        fn();
      }
    });
  }

  function init() {
    cacheDom();
    state = loadState();
    dom.itemDate.value = getTodayISO();
    bindEvents();
    renderAll();
    switchView('dashboard');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
