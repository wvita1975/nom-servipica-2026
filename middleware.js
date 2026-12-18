export const config = {
  matcher: '/:path*',
};

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

export default function middleware(request) {
  const expectedUser = process.env.BASIC_AUTH_USER;
  const expectedPass = process.env.BASIC_AUTH_PASS;

  // Si no se configuraron las variables de entorno en Vercel, no se bloquea
  // nada (evita dejarte fuera por error), pero no hay protección real.
  if (!expectedUser || !expectedPass) {
    return;
  }

  const authHeader = request.headers.get('authorization');

  if (authHeader && authHeader.startsWith('Basic ')) {
    try {
      const decoded = atob(authHeader.slice(6));
      const sep = decoded.indexOf(':');
      const user = decoded.slice(0, sep);
      const pass = decoded.slice(sep + 1);
      if (timingSafeEqual(user, expectedUser) && timingSafeEqual(pass, expectedPass)) {
        return; // autenticado, deja pasar la solicitud
      }
    } catch (e) {
      // decodificación inválida, cae al 401 de abajo
    }
  }

  return new Response('Acceso restringido — Servicios Picardi, C.A.', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Propuesta de Nomina Servipica"',
    },
  });
}
