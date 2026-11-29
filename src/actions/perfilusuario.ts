"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/session";

type ActionResult = { success: true } | { success: false; error: string };

type AddressFormValues = {
  street: string;
  numExt: string;
  numInt: string;
  neighborhood: string;
  city: string;
  state: string;
  zipCode: string;
};

type NormalizedAddress = Omit<AddressFormValues, "numInt"> & {
  numInt: string | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function getBuyerId() {
  const session = await getSession();
  if (!session || session.role !== "BUYER") return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, role: true },
  });

  return user?.role === "BUYER" ? user.id : null;
}

function normalizeAddress(input: unknown): NormalizedAddress | null {
  if (!isRecord(input)) return null;

  const street = typeof input.street === "string" ? input.street.trim() : "";
  const numExt = typeof input.numExt === "string" ? input.numExt.trim() : "";
  const numInt = typeof input.numInt === "string" ? input.numInt.trim() : "";
  const neighborhood =
    typeof input.neighborhood === "string" ? input.neighborhood.trim() : "";
  const city = typeof input.city === "string" ? input.city.trim() : "";
  const state = typeof input.state === "string" ? input.state.trim() : "";
  const zipCode = typeof input.zipCode === "string" ? input.zipCode.trim() : "";

  if (!street || !numExt || !neighborhood || !city || !state) return null;
  if (!/^\d{5}$/.test(zipCode)) return null;

  return {
    street,
    numExt,
    numInt: numInt || null,
    neighborhood,
    city,
    state,
    zipCode,
  };
}

export async function actualizarPerfil(input: {
  nombre: string;
  telefono: string;
}): Promise<ActionResult> {
  const userId = await getBuyerId();
  if (!userId) {
    return { success: false, error: "Inicia sesión con una cuenta de comprador." };
  }
  if (!isRecord(input)) {
    return { success: false, error: "Los datos del perfil no son válidos." };
  }

  const nombre =
    typeof input.nombre === "string" ? input.nombre.trim() : "";
  const telefono =
    typeof input.telefono === "string" ? input.telefono.trim() : "";

  if (!nombre) {
    return { success: false, error: "El nombre es obligatorio." };
  }
  if (nombre.length > 80) {
    return { success: false, error: "El nombre no puede exceder 80 caracteres." };
  }
  if (telefono && !/^\d{10}$/.test(telefono)) {
    return {
      success: false,
      error: "El teléfono debe tener exactamente 10 dígitos.",
    };
  }

  const updated = await prisma.user.updateMany({
    where: { id: userId, role: "BUYER" },
    data: { name: nombre, phone: telefono || null },
  });
  if (updated.count !== 1) {
    return { success: false, error: "No se pudo actualizar el perfil." };
  }

  revalidatePath("/perfilusuario");
  return { success: true };
}

export async function crearDireccion(
  input: AddressFormValues,
): Promise<ActionResult> {
  const userId = await getBuyerId();
  if (!userId) {
    return { success: false, error: "Inicia sesión con una cuenta de comprador." };
  }
  const address = normalizeAddress(input);
  if (!address) {
    return {
      success: false,
      error: "Completa los campos obligatorios y verifica el código postal de 5 dígitos.",
    };
  }

  await prisma.address.create({
    data: { ...address, userId, isActive: true },
    select: { id: true },
  });

  revalidatePath("/perfilusuario");
  return { success: true };
}

export async function reemplazarDireccion(
  addressId: string,
  input: AddressFormValues,
): Promise<ActionResult> {
  const userId = await getBuyerId();
  if (!userId) {
    return { success: false, error: "Inicia sesión con una cuenta de comprador." };
  }
  if (typeof addressId !== "string" || !addressId.trim()) {
    return { success: false, error: "La dirección seleccionada no es válida." };
  }
  const address = normalizeAddress(input);
  if (!address) {
    return {
      success: false,
      error: "Completa los campos obligatorios y verifica el código postal de 5 dígitos.",
    };
  }

  const result = await prisma.$transaction(async (transaction) => {
    const previous = await transaction.address.findFirst({
      where: { id: addressId, userId, isActive: true },
      select: { id: true },
    });
    if (!previous) {
      return {
        success: false as const,
        error: "La dirección ya no está disponible para esta cuenta.",
      };
    }

    const deactivated = await transaction.address.updateMany({
      where: { id: previous.id, userId, isActive: true },
      data: { isActive: false },
    });
    if (deactivated.count !== 1) {
      return {
        success: false as const,
        error: "La dirección cambió. Actualiza la página e inténtalo de nuevo.",
      };
    }

    await transaction.address.create({
      data: { ...address, userId, isActive: true },
      select: { id: true },
    });
    return { success: true as const };
  });

  if (!result.success) return result;
  revalidatePath("/perfilusuario");
  return { success: true };
}

export async function eliminarDireccion(addressId: string): Promise<ActionResult> {
  const userId = await getBuyerId();
  if (!userId) {
    return { success: false, error: "Inicia sesión con una cuenta de comprador." };
  }
  if (typeof addressId !== "string" || !addressId.trim()) {
    return { success: false, error: "La dirección seleccionada no es válida." };
  }

  const result = await prisma.$transaction(async (transaction) => {
    const address = await transaction.address.findFirst({
      where: { id: addressId, userId, isActive: true },
      select: { id: true },
    });
    if (!address) {
      return {
        success: false as const,
        error: "La dirección ya no está disponible para esta cuenta.",
      };
    }

    const linkedOrders = await transaction.order.count({
      where: { addressId: address.id },
    });

    if (linkedOrders > 0) {
      const deactivated = await transaction.address.updateMany({
        where: { id: address.id, userId, isActive: true },
        data: { isActive: false },
      });
      if (deactivated.count !== 1) {
        return {
          success: false as const,
          error: "La dirección cambió. Actualiza la página e inténtalo de nuevo.",
        };
      }
    } else {
      const deleted = await transaction.address.deleteMany({
        where: { id: address.id, userId, isActive: true },
      });
      if (deleted.count !== 1) {
        return {
          success: false as const,
          error: "La dirección cambió. Actualiza la página e inténtalo de nuevo.",
        };
      }
    }

    return { success: true as const };
  });

  if (!result.success) return result;
  revalidatePath("/perfilusuario");
  return { success: true };
}
