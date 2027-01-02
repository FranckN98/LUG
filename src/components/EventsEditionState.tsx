'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { EventEdition } from '@/content/events';

type EventsEditionContextValue = {
  selectedEdition: EventEdition;
  outgoingEdition: EventEdition | null;
  selectEdition: (edition: EventEdition) => void;
};

const EventsEditionContext = createContext<EventsEditionContextValue | null>(null);

export function EventsEditionProvider({
  initialEdition,
  children,
}: {
  initialEdition: EventEdition;
  children: ReactNode;
}) {
  const [selectedEdition, setSelectedEdition] = useState(initialEdition);
  const [outgoingEdition, setOutgoingEdition] = useState<EventEdition | null>(null);
  const outgoingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selectEdition = useCallback((edition: EventEdition) => {
    if (edition === selectedEdition) return;

    setOutgoingEdition(selectedEdition);
    setSelectedEdition(edition);
    if (outgoingTimer.current) clearTimeout(outgoingTimer.current);
    outgoingTimer.current = setTimeout(() => {
      setOutgoingEdition(null);
      outgoingTimer.current = null;
    }, 1200);
  }, [selectedEdition]);

  useEffect(() => () => {
    if (outgoingTimer.current) clearTimeout(outgoingTimer.current);
  }, []);

  return (
    <EventsEditionContext.Provider value={{ selectedEdition, outgoingEdition, selectEdition }}>
      {children}
    </EventsEditionContext.Provider>
  );
}

function useEventsEdition() {
  const context = useContext(EventsEditionContext);
  if (!context) throw new Error('Events edition components must be rendered inside EventsEditionProvider.');
  return context;
}

export function EventsDecorativeYear({ className }: { className: string }) {
  const { selectedEdition, outgoingEdition } = useEventsEdition();

  return (
    <span className={className} aria-hidden="true">
      <span className="events-hero-year-stack">
        {outgoingEdition && <span className="events-hero-year__outgoing">{outgoingEdition}</span>}
        <span className={outgoingEdition ? 'events-hero-year__incoming events-hero-year__transition-in' : 'events-hero-year__incoming'}>
          {selectedEdition}
        </span>
      </span>
    </span>
  );
}

export function useEventsEditionSelection() {
  const { selectedEdition, selectEdition } = useEventsEdition();
  return { selectedEdition, selectEdition };
}
