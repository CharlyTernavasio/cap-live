import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { DB_TOKEN } from '../../database/database.module';
import { CreateLocationDto } from './dto/create-location.dto';
import { UpdateLocationDto } from './dto/update-location.dto';

const DEFAULT_ORG = '00000000-0000-0000-0000-000000000001';

@Injectable()
export class LocationsService {
  constructor(@Inject(DB_TOKEN) private readonly db: any) {}

  async findAll(locationType?: string) {
    if (locationType) {
      return this.db`
        SELECT l.*, p.name as parent_name,
          COUNT(a.id)::int as asset_count
        FROM locations l
        LEFT JOIN locations p ON p.id = l.parent_location_id
        LEFT JOIN assets a ON a.current_location_id = l.id
        WHERE l.organization_id = ${DEFAULT_ORG} AND l.location_type = ${locationType}
        GROUP BY l.id, p.name ORDER BY l.name
      `;
    }
    return this.db`
      SELECT l.*, p.name as parent_name,
        COUNT(a.id)::int as asset_count
      FROM locations l
      LEFT JOIN locations p ON p.id = l.parent_location_id
      LEFT JOIN assets a ON a.current_location_id = l.id
      WHERE l.organization_id = ${DEFAULT_ORG}
      GROUP BY l.id, p.name ORDER BY l.location_type, l.name
    `;
  }

  async findOne(id: string) {
    const [row] = await this.db`
      SELECT l.*, p.name as parent_name
      FROM locations l
      LEFT JOIN locations p ON p.id = l.parent_location_id
      WHERE l.id = ${id} AND l.organization_id = ${DEFAULT_ORG}
    `;
    if (!row) throw new NotFoundException(`Location ${id} not found`);
    return row;
  }

  async create(dto: CreateLocationDto) {
    const [row] = await this.db`
      INSERT INTO locations (organization_id, location_type, name, description, parent_location_id)
      VALUES (${DEFAULT_ORG}, ${dto.locationType}, ${dto.name},
              ${dto.description ?? null}, ${dto.parentLocationId ?? null})
      RETURNING *
    `;
    return row;
  }

  async update(id: string, dto: UpdateLocationDto) {
    await this.findOne(id);
    const [row] = await this.db`
      UPDATE locations SET
        location_type      = COALESCE(${dto.locationType ?? null}, location_type),
        name               = COALESCE(${dto.name ?? null}, name),
        description        = COALESCE(${dto.description ?? null}, description),
        parent_location_id = COALESCE(${dto.parentLocationId ?? null}, parent_location_id)
      WHERE id = ${id}
      RETURNING *
    `;
    return row;
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.db`DELETE FROM locations WHERE id = ${id}`;
    return { deleted: true };
  }
}
