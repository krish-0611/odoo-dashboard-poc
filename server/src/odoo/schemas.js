import { z } from 'zod';

// Odoo sends `false` for empty values. Absent optional fields are tolerated.
const optional = (schema) => z.union([schema, z.literal(false)]).nullish();
const text = optional(z.string());
const id = z.number().int().positive();
const many2one = optional(
  z.union([
    z.tuple([id, z.union([z.string(), z.literal(false)])]),
    z.object({ id, display_name: text }),
  ]),
);
const dateTime = optional(z.string().regex(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/));
const dateOnly = optional(z.string().regex(/^\d{4}-\d{2}-\d{2}$/));

// Unknown keys are stripped, so only approved fields travel further.
export const recordSchemas = {
  'res.partner': z.object({
    id,
    name: text,
    email: text,
    phone: text,
    country_id: many2one,
    customer_rank: z.number().int().nullish(),
  }),
  'sale.order': z.object({
    id,
    name: text,
    partner_id: many2one,
    date_order: dateTime,
    state: text,
    amount_total: z.number().nullish(),
    currency_id: many2one,
  }),
  'account.move': z.object({
    id,
    name: text,
    partner_id: many2one,
    invoice_date: dateOnly,
    invoice_date_due: dateOnly,
    state: text,
    payment_state: text,
    amount_total: z.number().nullish(),
    amount_residual: z.number().nullish(),
    currency_id: many2one,
    move_type: z.literal('out_invoice').optional(),
  }),
};
