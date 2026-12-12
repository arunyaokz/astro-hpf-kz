import { DurableObject } from 'cloudflare:workers';
import { reserve, handle } from './intake.mjs';

// One object for the entire site. No user information ever crosses this RPC boundary.
export class IntakeBudget extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec(
      'CREATE TABLE IF NOT EXISTS budget (id INTEGER PRIMARY KEY, day INTEGER, daily INTEGER, minute INTEGER, calls INTEGER)'
    );
  }
  take() {
    return reserve(this.ctx.storage.sql, Date.now());
  }
}

export default { fetch: handle };
