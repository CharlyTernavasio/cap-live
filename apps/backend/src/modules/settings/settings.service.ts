import { Injectable, Inject, BadRequestException } from '@nestjs/common';
import { DB_TOKEN } from '../../database/database.module';
import * as bcrypt from 'bcrypt';

const DEFAULT_ORG = '00000000-0000-0000-0000-000000000001';

@Injectable()
export class SettingsService {
  constructor(@Inject(DB_TOKEN) private readonly db: any) {}

  async getOrg() {
    const [org] = await this.db`
      SELECT * FROM organizations WHERE id = ${DEFAULT_ORG}
    `;
    return org;
  }

  async updateOrg(dto: any) {
    const [org] = await this.db`
      UPDATE organizations SET
        name       = COALESCE(${dto.name     ?? null}, name),
        logo_url   = COALESCE(${dto.logoUrl  ?? null}, logo_url),
        metadata_json = COALESCE(${dto.metadata ?? null}, metadata_json)
      WHERE id = ${DEFAULT_ORG}
      RETURNING *
    `;
    return org;
  }

  // ── Verticals ──────────────────────────────────────────────
  async getVerticals(includeInactive = false) {
    if (includeInactive) {
      return this.db`SELECT * FROM verticals WHERE organization_id = ${DEFAULT_ORG} ORDER BY name`;
    }
    return this.db`SELECT * FROM verticals WHERE organization_id = ${DEFAULT_ORG} AND active = true ORDER BY name`;
  }

  async createVertical(dto: { slug: string; name: string; icon?: string }) {
    const [v] = await this.db`
      INSERT INTO verticals (organization_id, slug, name, icon)
      VALUES (${DEFAULT_ORG}, ${dto.slug}, ${dto.name}, ${dto.icon ?? '◈'})
      RETURNING *
    `;
    return v;
  }

  async updateVertical(id: string, dto: { name?: string; icon?: string; active?: boolean }) {
    const [v] = await this.db`
      UPDATE verticals SET
        name   = COALESCE(${dto.name   ?? null}, name),
        icon   = COALESCE(${dto.icon   ?? null}, icon),
        active = COALESCE(${dto.active ?? null}, active)
      WHERE id = ${id} AND organization_id = ${DEFAULT_ORG}
      RETURNING *
    `;
    return v;
  }

  async deleteVertical(id: string) {
    const [vSlug] = await this.db`SELECT slug FROM verticals WHERE id = ${id}`;
    const [cats] = await this.db`
      SELECT COUNT(*)::int as count FROM product_categories
      WHERE organization_id = ${DEFAULT_ORG} AND vertical = ${vSlug?.slug ?? ''}
    `;
    if (cats.count > 0) {
      throw new BadRequestException(
        `No se puede eliminar — tiene ${cats.count} categoría(s). Desactivalo en su lugar.`
      );
    }
    const [prods] = await this.db`
      SELECT COUNT(*)::int as count FROM products
      WHERE organization_id = ${DEFAULT_ORG} AND vertical = (
        SELECT slug FROM verticals WHERE id = ${id}
      )
    `;
    if (prods.count > 0) {
      throw new BadRequestException(
        `No se puede eliminar — tiene ${prods.count} producto(s) asociados. Desactivalo en su lugar.`
      );
    }
    await this.db`DELETE FROM verticals WHERE id = ${id} AND organization_id = ${DEFAULT_ORG}`;
    return { deleted: true };
  }

  // ── Categories ─────────────────────────────────────────────
  async getCategories(vertical?: string) {
    if (vertical) {
      return this.db`
        SELECT pc.*,
          pc.vertical as vertical_slug,
          COALESCE(v.name, pc.vertical) as vertical_name
        FROM product_categories pc
        LEFT JOIN verticals v ON v.slug = pc.vertical AND v.organization_id = ${DEFAULT_ORG}
        WHERE pc.organization_id = ${DEFAULT_ORG} AND pc.vertical = ${vertical}
        ORDER BY pc.name
      `;
    }
    return this.db`
      SELECT pc.*,
        pc.vertical as vertical_slug,
        COALESCE(v.name, pc.vertical) as vertical_name
      FROM product_categories pc
      LEFT JOIN verticals v ON v.slug = pc.vertical AND v.organization_id = ${DEFAULT_ORG}
      WHERE pc.organization_id = ${DEFAULT_ORG}
      ORDER BY pc.vertical, pc.name
    `;
  }

  async createCategory(dto: { name: string; vertical: string }) {
    const [existing] = await this.db`
      SELECT id FROM product_categories
      WHERE organization_id = ${DEFAULT_ORG}
        AND vertical = ${dto.vertical}
        AND LOWER(name) = LOWER(${dto.name})
    `;
    if (existing) throw new BadRequestException('Ya existe una categoría con ese nombre en este vertical');

    const [cat] = await this.db`
      INSERT INTO product_categories (organization_id, vertical, name)
      VALUES (${DEFAULT_ORG}, ${dto.vertical}, ${dto.name})
      RETURNING *
    `;
    return cat;
  }

  async updateCategory(id: string, dto: { name?: string; attributesSchema?: any[] }) {
    const [cat] = await this.db`
      UPDATE product_categories SET
        name              = COALESCE(${dto.name             ?? null}, name),
        attributes_schema = COALESCE(${dto.attributesSchema ? JSON.stringify(dto.attributesSchema) : null}::jsonb, attributes_schema)
      WHERE id = ${id} AND organization_id = ${DEFAULT_ORG}
      RETURNING *
    `;
    return cat;
  }

  async deleteCategory(id: string) {
    await this.db`
      DELETE FROM product_categories
      WHERE id = ${id} AND organization_id = ${DEFAULT_ORG}
    `;
    return { deleted: true };
  }

  // ── Suppliers ─────────────────────────────────────────────────
  async getSuppliers() {
    return this.db`
      SELECT * FROM suppliers
      WHERE organization_id = ${DEFAULT_ORG} AND active = true
      ORDER BY name
    `;
  }

  async createSupplier(dto: {
    name: string; contactName?: string; email?: string
    phone?: string; taxId?: string; address?: string; notes?: string
  }) {
    const [s] = await this.db`
      INSERT INTO suppliers (organization_id, name, contact_name, email, phone, tax_id, address, notes)
      VALUES (
        ${DEFAULT_ORG}, ${dto.name},
        ${dto.contactName ?? null}, ${dto.email   ?? null},
        ${dto.phone       ?? null}, ${dto.taxId   ?? null},
        ${dto.address     ?? null}, ${dto.notes   ?? null}
      )
      RETURNING *
    `;
    return s;
  }

  async updateSupplier(id: string, dto: any) {
    const [s] = await this.db`
      UPDATE suppliers SET
        name         = COALESCE(${dto.name        ?? null}, name),
        contact_name = COALESCE(${dto.contactName ?? null}, contact_name),
        email        = COALESCE(${dto.email       ?? null}, email),
        phone        = COALESCE(${dto.phone       ?? null}, phone),
        tax_id       = COALESCE(${dto.taxId       ?? null}, tax_id),
        address      = COALESCE(${dto.address     ?? null}, address),
        notes        = COALESCE(${dto.notes       ?? null}, notes),
        active       = COALESCE(${dto.active      ?? null}, active)
      WHERE id = ${id} AND organization_id = ${DEFAULT_ORG}
      RETURNING *
    `;
    return s;
  }

  async deleteSupplier(id: string) {
    const [prods] = await this.db`
      SELECT COUNT(*)::int as count FROM products WHERE supplier_id = ${id}
    `;
    if (prods.count > 0) {
      throw new BadRequestException(
        `No se puede eliminar — tiene ${prods.count} producto/s asociados.`
      );
    }
    await this.db`DELETE FROM suppliers WHERE id = ${id} AND organization_id = ${DEFAULT_ORG}`;
    return { deleted: true };
  }

  // ── Users ──────────────────────────────────────────────────
  async getUsers() {
    return this.db`
      SELECT id, email, name, role, active, allowed_verticals, created_at
      FROM users ORDER BY name
    `;
  }

  async createUser(dto: {
    email:             string
    name:              string
    role:              string
    password:          string
    allowedVerticals?: string[]
  }) {
    const hash = await bcrypt.hash(dto.password, 10);
    const [user] = await this.db`
      INSERT INTO users (email, name, role, password_hash, allowed_verticals)
      VALUES (
        ${dto.email}, ${dto.name}, ${dto.role}::user_role,
        ${hash},
        ${dto.allowedVerticals ?? []}
      )
      RETURNING id, email, name, role, active, allowed_verticals, created_at
    `;
    return user;
  }

  async updateUser(id: string, dto: {
    name?:             string
    role?:             string
    password?:         string
    active?:           boolean
    allowedVerticals?: string[]
  }) {
    let passwordHash: string | null = null;
    if (dto.password) {
      passwordHash = await bcrypt.hash(dto.password, 10);
    }

    // Build update query depending on whether allowedVerticals is provided
    if (dto.allowedVerticals !== undefined) {
      // postgres.js needs raw SQL for array literals
      const arrayLiteral = `{${dto.allowedVerticals.map(v => `"${v}"`).join(',')}}`;
      const [user] = await this.db`
        UPDATE users SET
          name              = COALESCE(${dto.name      ?? null}, name),
          role              = COALESCE(${dto.role      ?? null}::user_role, role),
          password_hash     = COALESCE(${passwordHash}, password_hash),
          active            = COALESCE(${dto.active    ?? null}, active),
          allowed_verticals = ${arrayLiteral}::text[]
        WHERE id = ${id}
        RETURNING id, email, name, role, active, allowed_verticals, created_at
      `;
      return user;
    }

    const [user] = await this.db`
      UPDATE users SET
        name          = COALESCE(${dto.name      ?? null}, name),
        role          = COALESCE(${dto.role      ?? null}::user_role, role),
        password_hash = COALESCE(${passwordHash}, password_hash),
        active        = COALESCE(${dto.active    ?? null}, active)
      WHERE id = ${id}
      RETURNING id, email, name, role, active, allowed_verticals, created_at
    `;
    return user;
  }
}
