<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import {
  BookOpen,
  FileText,
  Film,
  FolderPlus,
  LayoutGrid,
  Play,
  Printer,
  RefreshCw,
  Save,
  Settings,
  Sparkles,
  Users,
  Wand2,
} from "lucide-vue-next";
import { api } from "./api";
import ComicEditor from "./components/ComicEditor.vue";
import type { BookSummary, StatusResponse } from "./types";

type TabId = "overview" | "editor" | "prompts" | "pages" | "characters" | "settings";

const activeTab = ref<TabId>("overview");
const loading = ref(false);
const busyMessage = ref("");
const toast = ref("");

const books = ref<BookSummary[]>([]);
const activeSelection = ref({ bookSlug: "", volumeSlug: "" });
const data = ref<StatusResponse | null>(null);

const selectedPromptFile = ref("");
const promptDraft = ref("");

const selectedTrim = ref("us_comic");
const customWidth = ref(170);
const customHeight = ref(240);

const newBookForm = reactive({ slug: "", seriesTitle: "", publisherBadge: "نشر اسطوره" });
const newVolForm = reactive({ slug: "", issueBadge: "", volumeTitle: "" });
const showNewBook = ref(false);
const showNewVol = ref(false);

const configForm = reactive({
  seriesTitle: "",
  issueBadge: "",
  publisherBadge: "",
  targetPages: 16,
  masterStyle: "",
  negativePrompt: "",
  forbidText: true,
  forbidBorders: true,
  strictCharacterMatch: true,
  maxAutoRetries: 2,
});

function notify(msg: string) {
  toast.value = msg;
  setTimeout(() => {
    if (toast.value === msg) toast.value = "";
  }, 3000);
}

async function refreshAll() {
  const [booksRes, statusRes] = await Promise.all([api.getBooks(), api.getStatus()]);
  books.value = booksRes.books;
  activeSelection.value = booksRes.active;
  data.value = statusRes;

  const cfg = statusRes.config;
  configForm.seriesTitle = cfg.seriesTitle;
  configForm.issueBadge = cfg.issueBadge;
  configForm.publisherBadge = cfg.publisherBadge;
  configForm.targetPages = cfg.targetPages;
  configForm.masterStyle = cfg.masterStyle;
  configForm.negativePrompt = cfg.negativePrompt;
  configForm.forbidText = cfg.qaRules.forbidText;
  configForm.forbidBorders = cfg.qaRules.forbidBorders;
  configForm.strictCharacterMatch = cfg.qaRules.strictCharacterMatch;
  configForm.maxAutoRetries = cfg.qaRules.maxAutoRetries;

  if (statusRes.status.promptFiles.length > 0 && !selectedPromptFile.value) {
    selectedPromptFile.value = statusRes.status.promptFiles[0].fileName;
    promptDraft.value = statusRes.status.promptFiles[0].content;
  }
}

const currentBook = computed(() =>
  books.value.find((b) => b.book.slug === activeSelection.value.bookSlug),
);

async function runAction(label: string, fn: () => Promise<void>) {
  loading.value = true;
  busyMessage.value = label;
  try {
    await fn();
    await refreshAll();
  } catch (err: any) {
    notify(`Error: ${err.message}`);
  } finally {
    loading.value = false;
    busyMessage.value = "";
  }
}

async function onSwitchBookVolume(bookSlug: string, volumeSlug: string) {
  await runAction("Switching book/volume...", async () => {
    await api.selectBookVolume(bookSlug, volumeSlug);
    selectedPromptFile.value = "";
    notify(`Switched to ${bookSlug} / ${volumeSlug}`);
  });
}

async function onCreateBook() {
  if (!newBookForm.slug || !newBookForm.seriesTitle) return;
  await runAction("Creating book...", async () => {
    await api.createBook({ ...newBookForm });
    showNewBook.value = false;
    newBookForm.slug = "";
    newBookForm.seriesTitle = "";
    selectedPromptFile.value = "";
    notify("Book created!");
  });
}

async function onCreateVolume() {
  if (!newVolForm.slug || !newVolForm.issueBadge) return;
  await runAction("Creating volume...", async () => {
    await api.createVolume({
      bookSlug: activeSelection.value.bookSlug,
      ...newVolForm,
    });
    showNewVol.value = false;
    newVolForm.slug = "";
    newVolForm.issueBadge = "";
    newVolForm.volumeTitle = "";
    selectedPromptFile.value = "";
    notify("Volume created!");
  });
}

function selectPrompt(fileName: string) {
  selectedPromptFile.value = fileName;
  const found = data.value?.status.promptFiles.find((p) => p.fileName === fileName);
  promptDraft.value = found?.content || "";
}

async function saveCurrentPrompt() {
  if (!selectedPromptFile.value) return;
  await runAction("Saving prompt...", async () => {
    await api.savePrompt(selectedPromptFile.value, promptDraft.value);
    notify(`Saved ${selectedPromptFile.value}`);
  });
}

async function createNewPromptFile() {
  const name = window.prompt("New prompt filename (e.g. 07-epilogue.md):");
  if (!name) return;
  const normalized = name.endsWith(".md") ? name : `${name}.md`;
  await runAction("Creating prompt file...", async () => {
    await api.savePrompt(normalized, `# New Page\n- Setting: ...\n- Action: ...\n`);
    selectedPromptFile.value = normalized;
    notify(`Created ${normalized}`);
  });
}

async function saveSettings() {
  await runAction("Saving settings...", async () => {
    await api.saveConfig({
      seriesTitle: configForm.seriesTitle,
      issueBadge: configForm.issueBadge,
      publisherBadge: configForm.publisherBadge,
      targetPages: configForm.targetPages,
      masterStyle: configForm.masterStyle,
      negativePrompt: configForm.negativePrompt,
      qaRules: {
        forbidText: configForm.forbidText,
        forbidBorders: configForm.forbidBorders,
        strictCharacterMatch: configForm.strictCharacterMatch,
        maxAutoRetries: configForm.maxAutoRetries,
      },
    });
    notify("Settings saved!");
  });
}

async function exportPdf() {
  await runAction("Rendering headless PDF...", async () => {
    const res = await api.exportPdf({
      key: selectedTrim.value,
      widthMm: customWidth.value,
      heightMm: customHeight.value,
    });
    notify(`Exported ${res.pdfFile}`);
  });
}

onMounted(refreshAll);
</script>

<template>
  <div class="layout">
    <aside class="sidebar">
      <div class="brand">
        <span class="brand-icon"><BookOpen :size="17" /></span>
        <span>Comic Studio</span>
      </div>

      <div class="card" style="display: flex; flex-direction: column; gap: 8px">
        <div class="subtitle">Active Book & Volume</div>
        <select
          class="select"
          :value="activeSelection.bookSlug"
          @change="
            onSwitchBookVolume(
              ($event.target as HTMLSelectElement).value,
              books.find((b) => b.book.slug === ($event.target as HTMLSelectElement).value)
                ?.volumes[0]?.slug || 'vol-1',
            )
          "
        >
          <option v-for="b in books" :key="b.book.slug" :value="b.book.slug">
            {{ b.book.seriesTitle }} ({{ b.book.slug }})
          </option>
        </select>

        <select
          class="select"
          :value="activeSelection.volumeSlug"
          @change="
            onSwitchBookVolume(
              activeSelection.bookSlug,
              ($event.target as HTMLSelectElement).value,
            )
          "
        >
          <option v-for="v in currentBook?.volumes || []" :key="v.slug" :value="v.slug">
            {{ v.issueBadge }} — {{ v.slug }}
          </option>
        </select>

        <div style="display: flex; gap: 6px; margin-top: 4px">
          <button class="btn" style="flex: 1" @click="showNewBook = !showNewBook">
            <FolderPlus :size="14" /> Book
          </button>
          <button class="btn" style="flex: 1" @click="showNewVol = !showNewVol">
            <FolderPlus :size="14" /> Vol
          </button>
        </div>

        <div v-if="showNewBook" style="display: flex; flex-direction: column; gap: 6px; margin-top: 6px">
          <input v-model="newBookForm.slug" class="input" placeholder="Book slug (e.g. rostam)" />
          <input v-model="newBookForm.seriesTitle" class="input rtl" placeholder="عنوان کتاب" />
          <button class="btn primary" @click="onCreateBook">Create Book</button>
        </div>

        <div v-if="showNewVol" style="display: flex; flex-direction: column; gap: 6px; margin-top: 6px">
          <input v-model="newVolForm.slug" class="input" placeholder="Volume slug (e.g. vol-3)" />
          <input v-model="newVolForm.issueBadge" class="input rtl" placeholder="جلد سوم" />
          <input v-model="newVolForm.volumeTitle" class="input rtl" placeholder="عنوان فرعی" />
          <button class="btn primary" @click="onCreateVolume">Add Volume</button>
        </div>
      </div>

      <nav class="nav-list">
        <button class="nav-btn" :class="{ active: activeTab === 'overview' }" @click="activeTab = 'overview'">
          <LayoutGrid :size="16" /> Pipeline & Export
        </button>
        <button class="nav-btn" :class="{ active: activeTab === 'editor' }" @click="activeTab = 'editor'">
          <BookOpen :size="16" /> Comic Studio Editor
        </button>
        <button class="nav-btn" :class="{ active: activeTab === 'prompts' }" @click="activeTab = 'prompts'">
          <FileText :size="16" /> Prompts Editor
        </button>
        <button class="nav-btn" :class="{ active: activeTab === 'pages' }" @click="activeTab = 'pages'">
          <Film :size="16" /> Pages & Panels
        </button>
        <button class="nav-btn" :class="{ active: activeTab === 'characters' }" @click="activeTab = 'characters'">
          <Users :size="16" /> Character Bible
        </button>
        <button class="nav-btn" :class="{ active: activeTab === 'settings' }" @click="activeTab = 'settings'">
          <Settings :size="16" /> Book Settings
        </button>
      </nav>
    </aside>

    <main class="main" v-if="data">
      <header class="topbar">
        <div>
          <div class="title-lg rtl">{{ data.config.seriesTitle }} — {{ data.config.issueBadge }}</div>
          <div class="subtitle">
            {{ activeSelection.bookSlug }} / {{ activeSelection.volumeSlug }}
            <span v-if="busyMessage" style="color: #fbbf24; margin-left: 10px">● {{ busyMessage }}</span>
          </div>
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap">
          <button class="btn" :disabled="loading" @click="refreshAll">
            <RefreshCw :size="14" /> Refresh
          </button>
          <a
            v-if="data.status.hasHtmlBook"
            class="btn warm"
            :href="`/media/output/${data.config.outputHtmlName}`"
            target="_blank"
          >
            <BookOpen :size="14" /> Open Comic Editor
          </a>
        </div>
      </header>

      <!-- TAB 1: OVERVIEW & PIPELINE -->
      <template v-if="activeTab === 'overview'">
        <div class="kpi-grid">
          <div class="card">
            <div class="subtitle">Prompts</div>
            <div class="kpi-val">{{ data.status.promptFiles.length }}</div>
          </div>
          <div class="card">
            <div class="subtitle">Master Plan</div>
            <div class="kpi-val">
              {{ data.status.totalPages }} Pages
              <span class="badge" :class="data.status.hasMasterPlan ? 'ok' : 'warn'">
                {{ data.status.hasMasterPlan ? "READY" : "MISSING" }}
              </span>
            </div>
          </div>
          <div class="card">
            <div class="subtitle">Panels Art</div>
            <div class="kpi-val">
              {{ data.status.generatedPanels.length }} / {{ data.status.totalPanels }}
            </div>
          </div>
          <div class="card">
            <div class="subtitle">Shared Characters</div>
            <div class="kpi-val">
              {{ data.status.generatedCharacters.length }} / {{ data.status.totalCharacters }}
            </div>
          </div>
        </div>

        <div class="grid-2">
          <div class="card" style="display: flex; flex-direction: column; gap: 12px">
            <div style="font-weight: 700">Production Pipeline</div>
            <div style="display: flex; flex-wrap: wrap; gap: 8px">
              <button
                class="btn primary"
                :disabled="loading"
                @click="runAction('Generating Plan...', () => api.generatePlan(false).then(() => notify('Plan ready!')))"
              >
                <Wand2 :size="14" /> Plan / Update
              </button>
              <button
                class="btn"
                :disabled="loading"
                @click="runAction('Force Regenerating Plan...', () => api.generatePlan(true).then(() => notify('Regenerated!')))"
              >
                <Sparkles :size="14" /> Force Re-Plan
              </button>
              <button
                class="btn"
                :disabled="loading"
                @click="runAction('Building HTML & Flow Bundle...', () => api.buildBook().then(() => notify('Built HTML & Flow bundle!')))"
              >
                <Play :size="14" /> Build HTML + Flow
              </button>
              <button
                class="btn"
                :disabled="loading"
                @click="runAction('Generating Art via Gemini + QA...', () => api.generateImages().then(() => notify('Art generation finished!')))"
              >
                <Sparkles :size="14" /> Generate Art (Gemini)
              </button>
            </div>
          </div>

          <div class="card" style="display: flex; flex-direction: column; gap: 10px">
            <div style="font-weight: 700">Headless Vector PDF Export</div>
            <div style="display: flex; gap: 8px; align-items: center">
              <select v-model="selectedTrim" class="select">
                <option v-for="t in data.trims" :key="t.key" :value="t.key">{{ t.label }}</option>
                <option value="custom">Custom (mm)</option>
              </select>
              <button class="btn primary" :disabled="loading" @click="exportPdf">
                <Printer :size="14" /> Export PDF
              </button>
            </div>
            <div v-if="selectedTrim === 'custom'" style="display: flex; gap: 8px">
              <input v-model.number="customWidth" type="number" class="input" placeholder="Width mm" />
              <input v-model.number="customHeight" type="number" class="input" placeholder="Height mm" />
            </div>
            <div v-if="data.pdfFiles.length" style="display: flex; gap: 8px; flex-wrap: wrap">
              <a
                v-for="pdf in data.pdfFiles"
                :key="pdf"
                :href="`/media/output/${pdf}`"
                target="_blank"
                class="btn"
              >
                {{ pdf }}
              </a>
            </div>
          </div>
        </div>
      </template>

      <!-- TAB: VUE COMIC STUDIO EDITOR -->
      <template v-if="activeTab === 'editor'">
        <ComicEditor
          v-if="data.plan"
          :status-data="data"
          @notify="notify"
          @saved="refreshAll"
        />
        <div v-else class="card">No master-plan.json yet. Generate a plan first.</div>
      </template>

      <!-- TAB 2: PROMPTS EDITOR -->
      <template v-if="activeTab === 'prompts'">
        <div class="card" style="display: flex; flex-direction: column; gap: 12px">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap">
            <div style="display: flex; gap: 6px; flex-wrap: wrap">
              <button
                v-for="p in data.status.promptFiles"
                :key="p.fileName"
                class="btn"
                :class="{ primary: selectedPromptFile === p.fileName }"
                @click="selectPrompt(p.fileName)"
              >
                {{ p.fileName }}
              </button>
              <button class="btn" @click="createNewPromptFile">+ New Prompt</button>
            </div>
            <button class="btn primary" :disabled="loading" @click="saveCurrentPrompt">
              <Save :size="14" /> Save Prompt
            </button>
          </div>
          <textarea v-model="promptDraft" class="textarea" style="min-height: 360px; font-family: monospace" />
        </div>
      </template>

      <!-- TAB 3: PAGES & PANELS -->
      <template v-if="activeTab === 'pages'">
        <div v-if="!data.plan" class="card">No master-plan.json generated yet.</div>
        <div v-else style="display: flex; flex-direction: column; gap: 14px">
          <div v-for="page in data.plan.pages" :key="page.pageNumber" class="card">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px">
              <strong>Page {{ page.pageNumber }} — {{ page.layoutType }}</strong>
              <span class="subtitle rtl">{{ page.shahnamehPoem.hemistich1 }} ❖ {{ page.shahnamehPoem.hemistich2 }}</span>
            </div>
            <div class="kpi-grid">
              <div v-for="panel in page.panels" :key="panel.fileName" class="card" style="padding: 10px">
                <img
                  v-if="data.status.generatedPanels.includes(panel.fileName)"
                  :src="`/media/panels/${panel.fileName}`"
                  class="panel-thumb"
                />
                <div v-else class="panel-thumb" style="display: flex; align-items: center; justify-content: center; color: #64748b">
                  Missing: {{ panel.fileName }}
                </div>
                <div style="margin-top: 8px; font-size: 12px; display: flex; justify-content: space-between">
                  <span>{{ panel.fileName }} ({{ panel.aspectRatio }})</span>
                  <span class="badge" :class="data.status.generatedPanels.includes(panel.fileName) ? 'ok' : 'err'">
                    {{ data.status.generatedPanels.includes(panel.fileName) ? "OK" : "MISSING" }}
                  </span>
                </div>
                <div class="subtitle rtl" style="margin-top: 4px">
                  {{ panel.speechBubbles.length }} bubble(s)
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- TAB 4: CHARACTER BIBLE -->
      <template v-if="activeTab === 'characters'">
        <div class="grid-2">
          <div v-for="ch in data.characterAssets" :key="ch.name" class="card" style="display: flex; gap: 12px">
            <div style="display: flex; flex-direction: column; gap: 6px; flex-shrink: 0">
              <img
                v-if="ch.portraitExists"
                :src="`/media/characters/${ch.portraitFileName}`"
                title="Face Portrait (1:1)"
                style="width: 84px; height: 84px; object-fit: cover; border-radius: 8px; border: 1px solid #334155"
              />
              <div v-else style="width: 84px; height: 84px; border-radius: 8px; background: #111; display: flex; align-items: center; justify-content: center; font-size: 10px; color: #64748b">
                Portrait 1:1
              </div>
              <img
                v-if="ch.exists"
                :src="`/media/characters/${ch.fileName}`"
                title="Full Body (3:4)"
                style="width: 84px; height: 112px; object-fit: cover; border-radius: 8px; border: 1px solid #334155"
              />
              <div v-else style="width: 84px; height: 112px; border-radius: 8px; background: #111; display: flex; align-items: center; justify-content: center; font-size: 10px; color: #64748b">
                Full-Body 3:4
              </div>
            </div>
            <div style="flex: 1">
              <div style="font-weight: 700; display: flex; justify-content: space-between; align-items: center; gap: 6px">
                <span>{{ ch.name }}</span>
                <span class="badge" :class="ch.exists && ch.portraitExists ? 'ok' : 'warn'">
                  {{ ch.exists && ch.portraitExists ? "LOCKED (2/2)" : ch.exists || ch.portraitExists ? "PARTIAL (1/2)" : "PENDING" }}
                </span>
              </div>
              <p class="subtitle" style="margin-top: 6px; line-height: 1.5">{{ ch.visualDescription }}</p>
            </div>
          </div>
        </div>
      </template>

      <!-- TAB 5: BOOK SETTINGS -->
      <template v-if="activeTab === 'settings'">
        <div class="card" style="display: flex; flex-direction: column; gap: 12px; max-width: 780px">
          <div class="grid-2">
            <div>
              <label class="subtitle">Series Title</label>
              <input v-model="configForm.seriesTitle" class="input rtl" />
            </div>
            <div>
              <label class="subtitle">Issue Badge</label>
              <input v-model="configForm.issueBadge" class="input rtl" />
            </div>
            <div>
              <label class="subtitle">Publisher</label>
              <input v-model="configForm.publisherBadge" class="input rtl" />
            </div>
            <div>
              <label class="subtitle">Target Pages per Volume</label>
              <input v-model.number="configForm.targetPages" type="number" class="input" />
            </div>
          </div>
          <div>
            <label class="subtitle">Master Art Style</label>
            <textarea v-model="configForm.masterStyle" class="textarea" style="min-height: 90px" />
          </div>
          <div>
            <label class="subtitle">Negative Prompt</label>
            <textarea v-model="configForm.negativePrompt" class="textarea" style="min-height: 80px" />
          </div>
          <div style="display: flex; gap: 16px; flex-wrap: wrap; font-size: 13px">
            <label><input type="checkbox" v-model="configForm.forbidText" /> Forbid Text</label>
            <label><input type="checkbox" v-model="configForm.forbidBorders" /> Forbid Borders</label>
            <label><input type="checkbox" v-model="configForm.strictCharacterMatch" /> Strict Character Match</label>
          </div>
          <div>
            <button class="btn primary" :disabled="loading" @click="saveSettings">
              <Save :size="14" /> Save Settings
            </button>
          </div>
        </div>
      </template>
    </main>

    <div v-if="toast" class="toast">{{ toast }}</div>
  </div>
</template>
