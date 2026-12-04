import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/mobile-auth";

export async function GET(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { error: "Token ausente, inválido o expirado." },
        { status: 401 },
      );
    }

    return NextResponse.json({ user }, { status: 200 });
  } catch (error) {
    console.error("Error en GET /api/v1/auth/me:", error);
    return NextResponse.json(
      { error: "No se pudo obtener el usuario." },
      { status: 500 },
    );
  }
}
