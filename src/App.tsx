import { useEffect, useState } from 'react';
import {
  AppLanguage,
  AspectRatio,
  BottomTab,
  CatalogCardItem,
  ExportResolution,
  ExtendedAIToolId,
  PlanTier,
  ProjectDraft,
  SavedExport,
  SubscriptionState,
  ToolId,
} from './types/editor';
import { TRANSLATIONS } from './i18n/translations';
import { createStarterProjectFromCard } from './data/filmoraCatalog';
import { HomeScreen, Row2GalleryToolId } from './components/HomeScreen';
import { TemplatesView } from './components/TemplatesView';
import { DraftsView } from './components/DraftsView';
import { MyProjectsView } from './components/MyProjectsView';
import { MineView } from './components/MineView';
import { BottomNav } from './components/BottomNav';
import { AIToolModal } from './components/AIToolModal';
import { ExtendedAIToolPage } from './components/ExtendedAIToolPage';
import { EditorWorkspace } from './components/EditorWorkspace';
import { AICaptainModal } from './components/AICaptainModal';
import { ProPlanModal } from './components/ProPlanModal';
import { ShareModal, SharePayload } from './components/ShareModal';
import { VideoToScriptModal } from './components/VideoToScriptModal';

const DRAFTS_STORAGE_KEY = 'editor_ai_drafts_v1';
const LANG_STORAGE_KEY = 'editor_ai_lang_v1';
const RATIO_STORAGE_KEY = 'editor_ai_ratio_v1';
const SUB_STORAGE_KEY = 'editor_ai_sub_v1';

function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function loadInitialDrafts(): ProjectDraft[] {
  try {
    const raw = localStorage.getItem(DRAFTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadInitialLang(): AppLanguage {
  try {
    const raw = localStorage.getItem(LANG_STORAGE_KEY);
    if (raw === 'en' || raw === 'hi' || raw === 'or') return raw;
  } catch {
    // ignore
  }
  // Default Language: Odia
  return 'or';
}

function loadInitialRatio(): AspectRatio {
  try {
    const raw = localStorage.getItem(RATIO_STORAGE_KEY);
    if (
      raw === 'original' ||
      raw === '16:9' ||
      raw === '9:16' ||
      raw === '1:1' ||
      raw === '4:3' ||
      raw === '3:4' ||
      raw === '4:5'
    ) {
      return raw;
    }
  } catch {
    // ignore
  }
  return 'original';
}

function loadInitialSubscription(): SubscriptionState {
  const currentMonth = getCurrentMonthKey();
  try {
    const raw = localStorage.getItem(SUB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SubscriptionState;
      const sameMonth = parsed.monthKey === currentMonth;
      return {
        tier: parsed.tier || 'free',
        isPro: Boolean(parsed.isPro),
        activatedAt: parsed.activatedAt,
        paymentMethod: parsed.paymentMethod,
        monthlyExportsUsed: sameMonth ? Number(parsed.monthlyExportsUsed) || 0 : 0,
        monthKey: currentMonth,
      };
    }
  } catch {
    // ignore
  }
  return {
    tier: 'free',
    isPro: false,
    monthlyExportsUsed: 0,
    monthKey: currentMonth,
  };
}

export default function App() {
  const [language, setLanguage] = useState<AppLanguage>(loadInitialLang);
  const [defaultRatio, setDefaultRatio] = useState<AspectRatio>(loadInitialRatio);
  const [subscription, setSubscription] = useState<SubscriptionState>(loadInitialSubscription);
  const [activeTab, setActiveTab] = useState<BottomTab>('home');
  const [drafts, setDrafts] = useState<ProjectDraft[]>(loadInitialDrafts);
  const [activeProject, setActiveProject] = useState<ProjectDraft | null>(null);
  const [workspaceLaunchAction, setWorkspaceLaunchAction] = useState<
    'filters' | 'adjust' | 'format' | 'export' | 'trim' | 'background' | 'ultra-hd' | null
  >(null);
  const [aiModalMode, setAiModalMode] = useState<ToolId | 'marketing-ad' | null>(null);
  const [activeExtendedTool, setActiveExtendedTool] = useState<ExtendedAIToolId | null>(null);
  const [aiModalOverrideRatio, setAiModalOverrideRatio] = useState<AspectRatio | undefined>(
    undefined
  );
  const [showCaptainModal, setShowCaptainModal] = useState(false);
  const [showVideoToScriptModal, setShowVideoToScriptModal] = useState(false);
  const [row2InitialFile, setRow2InitialFile] = useState<File | null>(null);
  const [captainFocusBRoll, setCaptainFocusBRoll] = useState(false);
  const [showProModal, setShowProModal] = useState(false);
  const [proReasonNotice, setProReasonNotice] = useState<string | null>(null);
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);
  const [proToast, setProToast] = useState<string | null>(null);

  const [defaultRes, setDefaultRes] = useState<ExportResolution>('1080p');
  const [noWatermark, setNoWatermark] = useState<boolean>(true);
  const [exportsHistory, setExportsHistory] = useState<SavedExport[]>([]);

  const t = TRANSLATIONS[language];
  const freeExportsRemaining = Math.max(0, 3 - subscription.monthlyExportsUsed);

  // Enforce clean video defaults (No Text / Captions / Watermark / B-Roll Labels)
  useEffect(() => {
    try {
      localStorage.setItem('caption_default', 'OFF');
      localStorage.setItem('watermark_default', 'OFF');
      localStorage.setItem('broll_label_default', 'OFF');
    } catch {
      // ignore
    }
  }, []);

  // Persist language
  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // ignore
    }
  }, [language]);

  // Persist default aspect ratio
  useEffect(() => {
    try {
      localStorage.setItem(RATIO_STORAGE_KEY, defaultRatio);
    } catch {
      // ignore
    }
  }, [defaultRatio]);

  // Persist subscription state
  useEffect(() => {
    try {
      localStorage.setItem(SUB_STORAGE_KEY, JSON.stringify(subscription));
    } catch {
      // ignore
    }
  }, [subscription]);

  // Persist drafts automatically (Drafts Auto Save)
  useEffect(() => {
    try {
      localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(drafts));
    } catch {
      // ignore quota errors
    }
  }, [drafts]);

  const upsertDraft = (proj: ProjectDraft) => {
    setDrafts((prev) => {
      const exists = prev.some((d) => d.id === proj.id);
      if (exists) {
        return prev.map((d) => (d.id === proj.id ? proj : d));
      }
      return [proj, ...prev];
    });
  };

  const openProjectInWorkspace = (
    proj: ProjectDraft,
    launchAction?:
      | 'filters'
      | 'adjust'
      | 'format'
      | 'export'
      | 'trim'
      | 'background'
      | 'ultra-hd'
      | null
  ) => {
    upsertDraft(proj);
    setWorkspaceLaunchAction(launchAction || null);
    setActiveProject(proj);
    setAiModalMode(null);
    setActiveExtendedTool(null);
    setAiModalOverrideRatio(undefined);
    setShowCaptainModal(false);
  };

  const handleLaunchWorkspaceTool = (
    tool: 'filters' | 'adjust' | 'format' | 'export' | 'trim' | 'background' | 'ultra-hd'
  ) => {
    const targetProj = drafts[0] || createStarterProjectFromCard(undefined, defaultRatio);
    openProjectInWorkspace(targetProj, tool);
  };

  const handleNewProject = () => {
    const proj = createStarterProjectFromCard(undefined, defaultRatio);
    openProjectInWorkspace(proj, null);
  };

  const handleOpenCardTemplate = (card: CatalogCardItem) => {
    const proj = createStarterProjectFromCard(card, defaultRatio);
    if (card.toolTrigger === 'ai-auto-cut') {
      proj.clips = proj.clips.map((c) => ({ ...c, duration: 2.2, trimEnd: 2.2 }));
    } else if (card.toolTrigger === 'ai-ultra-hd') {
      proj.effects.ultraHd4K = true;
    } else if (card.toolTrigger === 'retouch') {
      proj.effects.retouchEnabled = true;
    } else if (card.toolTrigger === 'optical-flow') {
      proj.effects.opticalFlowEnabled = true;
    }
    openProjectInWorkspace(proj);
  };

  const handleUpdateActiveProject = (updated: ProjectDraft) => {
    setActiveProject(updated);
    upsertDraft(updated);
  };

  const handleDeleteDraft = (id: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  };

  const handleOpenProModal = (reason?: string) => {
    setProReasonNotice(reason || null);
    setShowProModal(true);
  };

  const handleActivatePlan = (tier: PlanTier, paymentMethod: string) => {
    setSubscription((prev) => ({
      ...prev,
      tier,
      isPro: tier !== 'free',
      activatedAt: Date.now(),
      paymentMethod,
    }));
    setNoWatermark(true);
    setShowProModal(false);
    setProReasonNotice(null);
    setProToast(t.pro.unlockedToast);
    setTimeout(() => setProToast(null), 3200);
  };

  const handleExportSaved = (exp: SavedExport) => {
    setExportsHistory((prev) => [exp, ...prev]);
    if (!subscription.isPro) {
      const currentMonth = getCurrentMonthKey();
      setSubscription((prev) => ({
        ...prev,
        monthKey: currentMonth,
        monthlyExportsUsed:
          prev.monthKey === currentMonth ? prev.monthlyExportsUsed + 1 : 1,
      }));
    }
  };

  return (
    <div className="min-h-screen bg-black text-white">
      {proToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[70] px-4 py-2.5 rounded-2xl bg-[#00E5B0] text-black text-xs font-display font-extrabold shadow-xl">
          {proToast}
        </div>
      )}

      {activeTab === 'home' && (
        <HomeScreen
          t={t}
          language={language}
          isPro={subscription.isPro}
          onChangeLanguage={setLanguage}
          onOpenProModal={() => handleOpenProModal()}
          onOpenAICaptain={(focusBRoll) => {
            setCaptainFocusBRoll(Boolean(focusBRoll));
            setShowCaptainModal(true);
          }}
          onOpenVideoToScript={() => setShowVideoToScriptModal(true)}
          onOpenLongEdit={() => {
            setAiModalOverrideRatio('16:9');
            setAiModalMode('ai-auto-cut');
          }}
          onOpenShortEdit={() => {
            setAiModalOverrideRatio('9:16');
            setAiModalMode('ai-auto-cut');
          }}
          onNewProject={handleNewProject}
          onOpenMarketingModal={() => {
            setAiModalOverrideRatio(undefined);
            setAiModalMode('marketing-ad');
          }}
          onSelectTool={(tool) => {
            setAiModalOverrideRatio(undefined);
            setAiModalMode(tool);
          }}
          onSelectExtendedTool={(tool) => {
            setRow2InitialFile(null);
            setActiveExtendedTool(tool);
          }}
          onOpenRow2GalleryTool={(tool: Row2GalleryToolId, file: File) => {
            setRow2InitialFile(file);
            if (tool === 'commentary') {
              setShowVideoToScriptModal(true);
            } else if (tool === 'broll') {
              setCaptainFocusBRoll(true);
              setShowCaptainModal(true);
            } else {
              const modeMap: Record<
                Exclude<Row2GalleryToolId, 'commentary' | 'broll'>,
                ExtendedAIToolId
              > = {
                meme: 'ai-meme-generator',
                hook: 'ai-hook-generator',
                faceswap: 'ai-face-swap',
                clipper: 'ai-podcast-clipper',
                tracking: 'ai-object-tracking',
                greenscreen: 'ai-green-screen-pro',
              };
              setActiveExtendedTool(modeMap[tool]);
            }
          }}
          onLaunchWorkspaceTool={handleLaunchWorkspaceTool}
          onOpenCardTemplate={handleOpenCardTemplate}
          onGoToTemplates={() => setActiveTab('templates')}
        />
      )}

      {activeTab === 'templates' && (
        <TemplatesView t={t} onUseTemplate={handleOpenCardTemplate} />
      )}

      {activeTab === 'drafts' && (
        <DraftsView
          t={t}
          drafts={drafts}
          exportsHistory={exportsHistory}
          onOpenDraft={(draft) => setActiveProject(draft)}
          onDeleteDraft={handleDeleteDraft}
          onNewProject={handleNewProject}
          onShareVideo={(payload) => setSharePayload(payload)}
        />
      )}

      {activeTab === 'my-projects' && (
        <MyProjectsView
          t={t}
          drafts={drafts}
          exportsHistory={exportsHistory}
          onOpenProject={(draft) => setActiveProject(draft)}
          onDeleteProject={handleDeleteDraft}
          onNewProject={handleNewProject}
          onShareVideo={(payload) => setSharePayload(payload)}
        />
      )}

      {activeTab === 'mine' && (
        <MineView
          t={t}
          language={language}
          onChangeLanguage={setLanguage}
          defaultRatio={defaultRatio}
          onChangeDefaultRatio={setDefaultRatio}
          defaultRes={defaultRes}
          onChangeDefaultRes={setDefaultRes}
          noWatermark={noWatermark}
          onToggleNoWatermark={setNoWatermark}
          exportsHistory={exportsHistory}
          subscription={subscription}
          onOpenProModal={() => handleOpenProModal()}
          onShareExport={(payload) => setSharePayload(payload)}
        />
      )}

      {!activeProject && !activeExtendedTool && (
        <BottomNav
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          draftCount={drafts.length}
          projectCount={exportsHistory.length + drafts.length}
          t={t}
        />
      )}

      {showCaptainModal && (
        <AICaptainModal
          t={t}
          language={language}
          defaultRatio={defaultRatio}
          initialFocusBRoll={captainFocusBRoll}
          initialFile={row2InitialFile}
          onClose={() => {
            setShowCaptainModal(false);
            setRow2InitialFile(null);
          }}
          onCompleteProject={openProjectInWorkspace}
        />
      )}

      {showVideoToScriptModal && (
        <VideoToScriptModal
          initialFile={row2InitialFile}
          onClose={() => {
            setShowVideoToScriptModal(false);
            setRow2InitialFile(null);
          }}
        />
      )}

      {aiModalMode && (
        <AIToolModal
          mode={aiModalMode}
          t={t}
          language={language}
          defaultRatio={defaultRatio}
          overrideRatio={aiModalOverrideRatio}
          onClose={() => {
            setAiModalMode(null);
            setAiModalOverrideRatio(undefined);
          }}
          onCreateProject={openProjectInWorkspace}
        />
      )}

      {activeExtendedTool && (
        <ExtendedAIToolPage
          mode={activeExtendedTool}
          language={language}
          defaultRatio={defaultRatio}
          initialFile={row2InitialFile}
          onClose={() => {
            setActiveExtendedTool(null);
            setRow2InitialFile(null);
          }}
          onCreateProject={openProjectInWorkspace}
        />
      )}

      {activeProject && (
        <EditorWorkspace
          project={activeProject}
          initialLaunchAction={workspaceLaunchAction}
          t={t}
          language={language}
          defaultRes={defaultRes}
          noWatermark={noWatermark}
          isPro={subscription.isPro}
          freeExportsRemaining={freeExportsRemaining}
          onOpenProModal={handleOpenProModal}
          onShareVideo={(payload) => setSharePayload(payload)}
          onUpdateProject={handleUpdateActiveProject}
          onExit={() => {
            setActiveProject(null);
            setWorkspaceLaunchAction(null);
          }}
          onExportSaved={handleExportSaved}
        />
      )}

      {showProModal && (
        <ProPlanModal
          t={t}
          subscription={subscription}
          reasonNotice={proReasonNotice}
          onClose={() => {
            setShowProModal(false);
            setProReasonNotice(null);
          }}
          onActivatePlan={handleActivatePlan}
        />
      )}

      {sharePayload && (
        <ShareModal
          t={t}
          payload={sharePayload}
          onClose={() => setSharePayload(null)}
        />
      )}
    </div>
  );
}
