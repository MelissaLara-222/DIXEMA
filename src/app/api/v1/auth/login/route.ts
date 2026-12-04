import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { SignJWT } from "jose";
import { z } from "zod";
import { getMobileAuthKey, mobileUserSelect } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El cuerpo JSON no es válido." },
      { status: 400 },
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "El correo electrónico o la contraseña no son válidos." },
      { status: 400 },
    );
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { ...mobileUserSelect, passwordHash: true },
    });

    if (
      !user?.passwordHash ||
      !(await bcrypt.compare(parsed.data.password, user.passwordHash))
    ) {
      return NextResponse.json(
        { error: "Credenciales incorrectas." },
        { status: 401 },
      );
    }

    const token = await new SignJWT({
      userId: user.id,
      role: user.role,
      email: user.email,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("7d")
      .sign(getMobileAuthKey());

    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      createdAt: user.createdAt,
      company: user.company,
    };
    return NextResponse.json({ token, user: safeUser }, { status: 200 });
  } catch (error) {
    console.error("Error en POST /api/v1/auth/login:", error);
    return NextResponse.json(
      { error: "Ocurrió un error al iniciar sesión." },
      { status: 500 },
    );
  }
}
