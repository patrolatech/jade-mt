import { expect, it, vi } from 'vitest';
import { createDatabasePool, type DatabasePool } from './pool.js';
import { PostgisGeometryRepository } from './postgis-geometry-repository.js';
import { InvalidGeometryError } from './geometry-repository.js';

it('does not coerce a missing PostGIS measurement to zero', async () => {
  const valid = { rows: [{ valid: true, area_m2: 10 }] };
  const client = {
    query: vi
      .fn()
      .mockResolvedValueOnce(valid)
      .mockResolvedValueOnce(valid)
      .mockResolvedValueOnce({
        rows: [{ area_m2: null, property_area_m2: 10 }],
      }),
    release: vi.fn(),
  };
  const pool = { connect: async () => client } as unknown as DatabasePool;
  const property = {
    type: 'Polygon' as const,
    coordinates: [
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
      ],
    ],
  };
  await expect(
    new PostgisGeometryRepository(pool).analyzeIntersection({
      property,
      event: property,
    }),
  ).rejects.toThrow('invalid area measurements');
  expect(client.release).toHaveBeenCalledOnce();
});

it('rejects unsupported property types before opening a database connection', async () => {
  const pool = createDatabasePool(
    'postgresql://unused:unused@example.invalid/unused',
  );
  try {
    await expect(
      new PostgisGeometryRepository(pool).validateProperty({
        type: 'Point',
        coordinates: [0, 0],
      }),
    ).rejects.toThrow(InvalidGeometryError);
  } finally {
    await pool.end();
  }
});

it('rejects oversized polygons before querying PostGIS', async () => {
  const pool = createDatabasePool(
    'postgresql://unused:unused@example.invalid/unused',
  );
  try {
    await expect(
      new PostgisGeometryRepository(pool).validateProperty({
        type: 'Polygon',
        coordinates: [Array.from({ length: 5_001 }, () => [-55, -12])],
      }),
    ).rejects.toMatchObject({
      name: 'InvalidGeometryError',
      reason: expect.stringContaining('5000'),
    });
  } finally {
    await pool.end();
  }
});
