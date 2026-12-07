import { useMemo, useState } from 'react';
import type { UiCard } from '@atom/shared';
import { useAuth } from './hooks/useAuth';
import { useAtomSession } from './hooks/useAtomSession';
import { AuthGate } from './components/AuthGate';
import { StarfieldCanvas } from './components/StarfieldCanvas';
import { CaptionBar } from './components/CaptionBar';
import { SpatialCardFrame } from './components/SpatialCardFrame';
import { VoiceCommandOverlay } from './components/VoiceCommandOverlay';
import { ApprovalModal } from './components/ApprovalModal';
import { ConnectorDrawer } from './components/ConnectorDrawer';
import { ChecklistCardView } from './components/cards/ChecklistCardView';
import { SystemCapabilitiesCardView } from './components/cards/SystemCapabilitiesCardView';
import { ImprovementIdeasCardView } from './components/cards/ImprovementIdeasCardView';
import { CalendarCardView } from './components/cards/CalendarCardView';
import { EmailListCardView } from './components/cards/EmailListCardView';
import { JobPipelineCardView } from './components/cards/JobPipelineCardView';
import { LogsCardView } from './components/cards/LogsCardView';

export default function App() {
  const auth = useAuth();
  const session = useAtomSession(auth.status === 'authenticated', auth.signOut);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [voiceOverlayOpen, setVoiceOverlayOpen] = useState(false);
  const [showTextInput, setShowTextInput] = useState(false);

  const handleStartVoice = () => {
    setShowTextInput(false);
    setVoiceOverlayOpen(true);
    void session.startLiveVoice();
  };

  const handleEndVoice = () => {
    setVoiceOverlayOpen(false);
    setShowTextInput(false);
    session.stopLiveVoice();
  };

  const handleToggleOverlayMic = () => {
    if (session.audio.micActive) {
      session.audio.stopMic();
    } else {
      void session.audio.startMic();
    }
  };

  const handleHeaderChatClick = () => {
    if (voiceOverlayOpen) {
      handleEndVoice();
    } else {
      handleStartVoice();
    }
  };

  const activeContextLabel = useMemo(() => {
    if (session.selectedItemIds.length > 0) {
      const id = session.selectedItemIds[0];
      for (const card of Object.values(session.cards)) {
        if (card.type === 'ChecklistCard') {
          const item = card.items.find((i) => i.id === id);
          if (item) return `Task: ${item.title}`;
        }
        if (card.type === 'CalendarCard') {
          const evt = card.events.find((e) => e.id === id);
          if (evt) return `Event: ${evt.title}`;
        }
        if (card.type === 'EmailListCard') {
          const mail = card.emails.find((m) => m.threadId === id);
          if (mail) return `Mail: ${mail.subject}`;
        }
        if (card.type === 'JobPipelineCard') {
          const app = card.applications.find((a) => a.id === id);
          if (app) return `Job: ${app.company}`;
        }
        if (card.type === 'ImprovementIdeasCard') {
          const idea = card.ideas.find((i) => i.id === id);
          if (idea) return `Upgrade: ${idea.title}`;
        }
        if (card.type === 'LogsCard') {
          const entry = card.entries.find((l) => l.id === id);
          if (entry) return `Log: ${entry.entryDate}`;
        }
      }
      return `${session.selectedItemIds.length} selected`;
    }
    if (session.focusedCardId && session.cards[session.focusedCardId]) {
      return session.cards[session.focusedCardId].title;
    }
    return 'Global HUD';
  }, [session.cards, session.focusedCardId, session.selectedItemIds]);

  if (auth.status === 'loading') {
    return (
      <>
        <StarfieldCanvas />
        <div className="auth-loading" role="status">
          <span className="badge cyan">ATOM // SECURE LINK</span>
          <span>Checking session...</span>
        </div>
      </>
    );
  }

  if (auth.status === 'unauthenticated') {
    return (
      <>
        <StarfieldCanvas />
        <AuthGate
          error={auth.error}
          onSignIn={auth.signIn}
          onClearError={auth.clearError}
        />
      </>
    );
  }

  const renderCardBody = (card: UiCard) => {
    switch (card.type) {
      case 'ChecklistCard':
        return (
          <ChecklistCardView
            cardId={card.cardId}
            items={card.items}
            selectedIds={session.selectedItemIds}
            onSelectItem={session.toggleSelectItem}
          />
        );
      case 'SystemCapabilitiesCard':
        return (
          <SystemCapabilitiesCardView
            connectors={card.connectors}
            recentErrorsCount={card.recentErrorsCount}
            runtimeInfo={card.runtimeInfo}
          />
        );
      case 'ImprovementIdeasCard':
        return (
          <ImprovementIdeasCardView
            cardId={card.cardId}
            ideas={card.ideas}
            selectedIds={session.selectedItemIds}
            onSelectItem={session.toggleSelectItem}
          />
        );
      case 'CalendarCard':
        return (
          <CalendarCardView
            cardId={card.cardId}
            events={card.events}
            selectedIds={session.selectedItemIds}
            onSelectItem={session.toggleSelectItem}
          />
        );
      case 'EmailListCard':
        return (
          <EmailListCardView
            cardId={card.cardId}
            emails={card.emails}
            selectedIds={session.selectedItemIds}
            onSelectItem={session.toggleSelectItem}
          />
        );
      case 'JobPipelineCard':
        return (
          <JobPipelineCardView
            cardId={card.cardId}
            applications={card.applications}
            selectedIds={session.selectedItemIds}
            onSelectItem={session.toggleSelectItem}
          />
        );
      case 'LogsCard':
        return (
          <LogsCardView
            cardId={card.cardId}
            entries={card.entries}
            availableDates={card.availableDates}
            selectedIds={session.selectedItemIds}
            onSelectItem={session.toggleSelectItem}
          />
        );
    }
  };

  const allCards = Object.values(session.cards);
  const leftCards = allCards.filter(
    (c) => (session.layouts[c.cardId]?.zone ?? 'canvas') === 'left_rail'
  );
  const canvasCards = allCards.filter(
    (c) => (session.layouts[c.cardId]?.zone ?? 'canvas') === 'canvas'
  );

  return (
    <>
      <StarfieldCanvas elevated={voiceOverlayOpen} />

      <div className="hud-shell">
        <CaptionBar
          atomState={session.atomState}
          modelName={session.modelName}
          wsConnected={session.wsConnected}
          geminiStatus={session.geminiStatus}
          geminiDetail={session.geminiDetail}
          chatOpen={voiceOverlayOpen}
          onRecheckGemini={() => void session.recheckGemini()}
          onToggleChat={handleHeaderChatClick}
          onOpenConnectors={() => setDrawerOpen(true)}
          userEmail={auth.email}
          onSignOut={auth.signOut}
        />

        {(session.errorBanner || session.audio.micError) && (
          <div
            style={{
              padding: '8px 24px',
              background: 'var(--error-container)',
              borderBottom: '1px solid rgba(255, 180, 171, 0.4)',
              color: '#FFDAD6',
              fontSize: 12,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
          >
            <span>{session.errorBanner || session.audio.micError}</span>
            <button
              type="button"
              className="hud-btn"
              style={{ padding: '3px 10px', fontSize: 11 }}
              onClick={() => session.setErrorBanner(null)}
            >
              Dismiss
            </button>
          </div>
        )}

        <main className="workspace-main">
          <div className="deck-grid">
            <div className="rail-column">
              <div className="column-eyebrow">
                <span>LEFT DOCK</span>
                <span>DOCK / FLOAT</span>
              </div>
              <aside aria-label="Left Dock Rail" className="left-dock-rail">
                {leftCards.map((card) => {
                  const layout = session.layouts[card.cardId];
                  if (!layout) return null;
                  return (
                    <SpatialCardFrame
                      key={card.cardId}
                      layout={layout}
                      title={card.title}
                      focused={session.focusedCardId === card.cardId}
                      onFocus={() => session.setFocusedCardId(card.cardId)}
                      onUpdateLayout={(patch) => session.updateLayout(card.cardId, patch)}
                    >
                      {renderCardBody(card)}
                    </SpatialCardFrame>
                  );
                })}
              </aside>
            </div>

            <div className="stage-column">
              <div className="column-eyebrow">
                <span>FREE-MOVE STAGE</span>
                <span>DRAG HEADERS TO REPOSITION</span>
              </div>
              <section aria-label="Free-Move Workspace Canvas" className="free-stage-grid">
                {canvasCards.map((card) => {
                  const layout = session.layouts[card.cardId];
                  if (!layout) return null;
                  return (
                    <SpatialCardFrame
                      key={card.cardId}
                      layout={layout}
                      title={card.title}
                      focused={session.focusedCardId === card.cardId}
                      onFocus={() => session.setFocusedCardId(card.cardId)}
                      onUpdateLayout={(patch) => session.updateLayout(card.cardId, patch)}
                    >
                      {renderCardBody(card)}
                    </SpatialCardFrame>
                  );
                })}
              </section>
            </div>
          </div>
        </main>

        <VoiceCommandOverlay
          open={voiceOverlayOpen}
          showTextInput={showTextInput}
          atomState={session.atomState}
          micActive={session.audio.micActive}
          speakerMuted={session.audio.speakerMuted}
          interimSpeech={session.audio.interimSpeech}
          transcripts={session.transcripts}
          pendingProposal={session.pendingProposals[0]}
          onToggleTextInput={() => setShowTextInput((v) => !v)}
          onSendText={session.sendTextTurn}
          onToggleMic={handleToggleOverlayMic}
          onToggleSpeakerMute={session.audio.toggleSpeakerMute}
          onBargeIn={session.triggerBargeIn}
          onEndSession={handleEndVoice}
          onDecideProposal={session.decideProposal}
        />

        {session.pendingProposals[0] && !voiceOverlayOpen && (
          <ApprovalModal
            proposal={session.pendingProposals[0]}
            onDecide={session.decideProposal}
          />
        )}

        {drawerOpen && (
          <ConnectorDrawer
            connectors={session.connectors}
            googleAuth={session.googleAuth}
            preferredHonorific={session.preferredHonorific}
            onUpdateHonorific={(h) => void session.updateHonorific(h)}
            onToggle={(id, enabled) => void session.toggleConnector(id, enabled)}
            onDisconnectGoogle={() => void session.disconnectGoogle()}
            onClose={() => setDrawerOpen(false)}
          />
        )}
      </div>
    </>
  );
}
