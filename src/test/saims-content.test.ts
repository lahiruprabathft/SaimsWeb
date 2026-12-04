import { describe, it, expect } from 'vitest';
import { modules } from '@/lib/saims-content';

describe('SAIMS product availability', () => {
 it('marks POS as Available', () => { expect(modules.find(m=>m.slug==='pos')?.status).toBe('Available'); });
 it('marks PMS as Planned', () => { expect(modules.find(m=>m.slug==='pms')?.status).toBe('Planned'); });
 it('marks Inventory as Planned', () => { expect(modules.find(m=>m.slug==='inventory')?.status).toBe('Planned'); });
 it('marks Payroll as Planned', () => { expect(modules.find(m=>m.slug==='payroll')?.status).toBe('Planned'); });
 it('marks Finance as Planned', () => { expect(modules.find(m=>m.slug==='finance')?.status).toBe('Planned'); });
});

import { documentSchema } from "@/lib/cms-model";
import { publicCatalog } from "@/lib/public-catalog";

it("loads every initial public document into the CMS editor", () => {
  for (const [path, content] of Object.entries(publicCatalog)) {
    const result = documentSchema.safeParse(content);
    expect(result.success, `${path}: ${result.error?.message ?? ""}`).toBe(true);
  }
});
