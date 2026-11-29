'use client';

import { useState } from 'react';
import { ActingForSwitch } from '@/components/acting-for-switch';
import { OrdersList } from '@/components/orders-list';

interface Identity {
  id: string;
  name: string;
}

export function OrdersTabs({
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
      <h1 className="text-2xl font-bold text-text">Orders</h1>
      <p className="mt-1 text-text-secondary">
        {isSelf ? 'Your purchases from community vendors.' : 'Purchases from community vendors.'}
      </p>

      <ActingForSwitch elders={elders} selfId={self.id} activeId={active.id} onChange={setActiveId} className="mt-4" />

      <div className="mt-6">
        <OrdersList elderUserId={active.id} />
      </div>
    </div>
  );
}
