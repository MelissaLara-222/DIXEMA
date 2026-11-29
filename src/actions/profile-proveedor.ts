"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/session";

type ActionResult = { success: true } | { success: false; error: string };

type CompanyInput = {
  legalName: string;
  rfc: string;
  description: string;
  website: string;
  phone: string;
  logoUrl: string;
};

type NormalizedCompany = {
  legalName: string;
  rfc: string | null;
  description: string | null;
  website: string | null;
  phone: string | null;
  logoUrl: string | null;
};

class CompanyLinkError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function normalizeCompanyInput(input: unknown):
  | { success: true; data: NormalizedCompany }
  | { success: false; error: string } {
  if (!isRecord(input)) {
    return { success: false, error: "Los datos de la empresa no son válidos." };
  }

  const legalName =
    typeof input.legalName === "string" ? input.legalName.trim() : "";
  const rawRfc = typeof input.rfc === "string" ? input.rfc.trim() : "";
  const description =
    typeof input.description === "string" ? input.description.trim() : "";
  const rawWebsite =
    typeof input.website === "string" ? input.website.trim() : "";
  const phone = typeof input.phone === "string" ? input.phone.trim() : "";
  const rawLogoUrl =
    typeof input.logoUrl === "string" ? input.logoUrl.trim() : "";

  if (!legalName) {
    return { success: false, error: "La razón social es obligatoria." };
  }
  if (legalName.length > 120) {
    return {
      success: false,
      error: "La razón social no puede exceder 120 caracteres.",
    };
  }

  const rfc = rawRfc.toLocaleUpperCase("es-MX");
  if (rfc && !/^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/.test(rfc)) {
    return { success: false, error: "Escribe un RFC válido." };
  }

  if (description.length > 500) {
    return {
      success: false,
      error: "La descripción no puede exceder 500 caracteres.",
    };
  }

  let website: string | null = null;
  if (rawWebsite) {
    try {
      const parsed = new URL(rawWebsite);
      if (
        (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
        !parsed.hostname ||
        parsed.username ||
        parsed.password
      ) {
        return {
          success: false,
          error: "El sitio web debe ser una URL válida con http o https.",
        };
      }
      website = parsed.toString();
    } catch {
      return {
        success: false,
        error: "El sitio web debe ser una URL válida con http o https.",
      };
    }
  }

  let logoUrl: string | null = null;
  if (rawLogoUrl) {
    try {
      const parsed = new URL(rawLogoUrl);
      if (parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com") {
        return {
          success: false,
          error: "El logo debe ser una imagen alojada en Cloudinary.",
        };
      }
      logoUrl = parsed.toString();
    } catch {
      return {
        success: false,
        error: "La URL del logo no es válida.",
      };
    }
  }

  return {
    success: true,
    data: {
      legalName,
      rfc: rfc || null,
      description: description || null,
      website,
      phone: phone || null,
      logoUrl,
    },
  };
}

export async function actualizarEmpresa(
  input: CompanyInput,
): Promise<ActionResult> {
  const session = await getSession();
  if (!session || session.role !== "SELLER") {
    return {
      success: false,
      error: "Inicia sesión con una cuenta de proveedor.",
    };
  }

  const normalized = normalizeCompanyInput(input);
  if (!normalized.success) return normalized;

  try {
    const result = await prisma.$transaction(async (transaction) => {
      const seller = await transaction.user.findUnique({
        where: { id: session.userId },
        select: { id: true, role: true, companyId: true },
      });
      if (!seller || seller.role !== "SELLER") {
        return {
          success: false as const,
          error: "No se encontró una cuenta de proveedor válida.",
        };
      }

      if (seller.companyId) {
        const company = await transaction.company.findUnique({
          where: { id: seller.companyId },
          select: { id: true },
        });
        if (!company) {
          return {
            success: false as const,
            error: "No se encontró la empresa vinculada a tu cuenta.",
          };
        }
      }

      if (normalized.data.rfc) {
        const existingRfc = await transaction.company.findFirst({
          where: {
            rfc: normalized.data.rfc,
            ...(seller.companyId ? { id: { not: seller.companyId } } : {}),
          },
          select: { id: true },
        });
        if (existingRfc) {
          return {
            success: false as const,
            error: "Este RFC ya está registrado",
          };
        }
      }

      if (seller.companyId) {
        await transaction.company.update({
          where: { id: seller.companyId },
          data: {
            legalName: normalized.data.legalName,
            rfc: normalized.data.rfc,
            description: normalized.data.description,
            website: normalized.data.website,
            logoUrl: normalized.data.logoUrl,
          },
        });
      } else {
        const company = await transaction.company.create({
          data: {
            legalName: normalized.data.legalName,
            rfc: normalized.data.rfc,
            description: normalized.data.description,
            website: normalized.data.website,
            logoUrl: normalized.data.logoUrl,
          },
          select: { id: true },
        });
        const linked = await transaction.user.updateMany({
          where: {
            id: seller.id,
            role: "SELLER",
            companyId: null,
          },
          data: { companyId: company.id },
        });
        if (linked.count !== 1) throw new CompanyLinkError();
      }

      await transaction.user.update({
        where: { id: seller.id },
        data: { phone: normalized.data.phone },
      });

      return { success: true as const };
    });

    if (!result.success) return result;
    revalidatePath("/profile_proveedor");
    return { success: true };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { success: false, error: "Este RFC ya está registrado" };
    }
    if (error instanceof CompanyLinkError) {
      return {
        success: false,
        error: "La cuenta cambió. Actualiza la página e inténtalo de nuevo.",
      };
    }
    throw error;
  }
}
