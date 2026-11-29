"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { requestPasswordReset } from "@/actions/auth";
import "./olvide_contrasena.css";
import Link from "next/link";
import {
  getPasswordRecoveryLoginPath,
  getPasswordRecoveryRole,
} from "@/lib/password-recovery-role";

function OlvideContrasenaForm() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const emailParam = searchParams.get("email") ?? "";
  const role = getPasswordRecoveryRole(searchParams.get("role"));
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [email, setEmail] = useState(emailParam);

  useEffect(() => {
    setEmail(emailParam);
  }, [emailParam]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    const formData = new FormData(e.currentTarget);
    const result = await requestPasswordReset(formData);

    if (result?.error) {
      setErrorMsg(result.error);
      setLoading(false);
    }
  };

  return (
    <div className="background-dots" key={pathname}>
      <div className="card">
        <button className="btn-back" onClick={() => router.back()}>
          <svg height="16" width="16" viewBox="0 0 1024 1024">
            <path d="M874.690416 495.52477c0 11.2973-9.168824 20.466124-20.466124 20.466124l-604.773963 0 188.083679 188.083679c7.992021 7.992021 7.992021 20.947078 0 28.939099-4.001127 3.990894-9.240455 5.996574-14.46955 5.996574-5.239328 0-10.478655-1.995447-14.479783-5.996574l-223.00912-223.00912c-3.837398-3.837398-5.996574-9.046027-5.996574-14.46955 0-5.433756 2.159176-10.632151 5.996574-14.46955l223.019353-223.029586c7.992021-7.992021 20.957311-7.992021 28.949332 0 7.992021 8.002254 7.992021 20.957311 0 28.949332l-188.073446 188.073446 604.753497 0C865.521592 475.058646 874.690416 484.217237 874.690416 495.52477z"></path>
          </svg>
          <span>Regresar</span>
        </button>

        <div className="icon-container">
          <div className="icon-circle">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
              <path d="M12.65 10C11.83 7.67 9.61 6 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6c2.61 0 4.83-1.67 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z" />
            </svg>
          </div>
        </div>

        <h2>¿Olvidaste tu contraseña?</h2>
        <p>
          Ingresa tu correo electrónico para mandar un código de verificación
        </p>

        {errorMsg && (
          <p style={{ color: "red", fontSize: "14px" }}>{errorMsg}</p>
        )}

        <form onSubmit={handleSubmit}>
          <input type="hidden" name="role" value={role} />
          <div className="input-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              name="email"
              placeholder="Ingresa tu correo"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn-reset" disabled={loading}>
            {loading ? "Enviando..." : "Enviar código de verificación"}
          </button>
        </form>

        <Link
          href={getPasswordRecoveryLoginPath(role)}
          className="back-to-login"
        >
          Regresar al login
        </Link>
      </div>
    </div>
  );
}

export default function OlvideContrasena() {
  return (
    <Suspense fallback={<div className="background-dots">Cargando...</div>}>
      <OlvideContrasenaForm />
    </Suspense>
  );
}
