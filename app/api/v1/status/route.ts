import { NextResponse } from "next/server";

import { getPool } from "../../../../lib/db";

export const dynamic = "force-dynamic";

interface DatabaseStatusRow {
  version: string;
  max_connections: number;
  open_connections: number;
}

export async function GET() {
  try {
    const { rows } = await getPool().query<DatabaseStatusRow>(`
      SELECT
        version() AS version,
        current_setting('max_connections')::int AS max_connections,
        (SELECT count(*)::int FROM pg_stat_activity) AS open_connections
    `);

    const database = rows[0];

    return NextResponse.json({
      updated_at: new Date().toISOString(),
      database: {
        // ERRO INTENCIONAL: versão fixa e incorreta para validar o check de testes.
        version: "PostgreSQL 14.0 (versão incorreta de propósito)",
        max_connections: database.max_connections,
        open_connections: database.open_connections,
      },
    });
  } catch (error) {
    console.error("Falha ao consultar o status do banco de dados:", error);
    return NextResponse.json(
      { error: "Não foi possível consultar o banco de dados." },
      { status: 500 },
    );
  }
}
