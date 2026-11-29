'use client';

import { useState } from 'react';
import { ActingForSwitch } from '@/components/acting-for-switch';
import { PayScreen } from '@/components/pay-screen';

interface Identity {
  id: string;
  name: string;
}

export function PaymentsTabs({
  elders,
  self,
}: {
  /** Every linked elder. Empty when there is none yet: "for myself" is then the only view. */
  elders: Identity[];
  self: Identity;
}) {
  const [activeId, setActiveId] = useState(elders[0]?.id ?? self.id);
  const active = elders.find((e) => e.id === activeId) ?? self;
  const isSelf = active.id === self.id;

  return (
    <div>
      <h1 className="text-2xl font-bold text-text">Payments</h1>
      <p className="mt-1 text-text-secondary">
        {isSelf ? 'Your own association fees and household bills.' : "Association fees and household bills for this elder's home."}
      </p>

      <ActingForSwitch elders={elders} selfId={self.id} activeId={active.id} onChange={setActiveId} className="mt-4" />

      <div className="mt-6">
        <PayScreen key={active.id} elderUserId={active.id} />
      </div>
    </div>
  );
}
