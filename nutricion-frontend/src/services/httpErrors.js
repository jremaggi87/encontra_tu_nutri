export function getHttpErrorState(error, fallbackTitle = 'Ocurrió un error') {
  const status = Number(error?.status || 0);
  const detail = error instanceof Error ? error.message : 'Intentá nuevamente en unos segundos.';

  if (status === 401) {
    return {
      status,
      title: 'Sesión no autorizada',
      description: 'Tu sesión no tiene permisos o expiró. Ingresá de nuevo desde el menú de perfil y reintentá.',
      icon: 'lock-closed-outline',
      retryLabel: 'Reintentar',
    };
  }

  if (status === 404) {
    return {
      status,
      title: 'Contenido no encontrado',
      description: 'El recurso solicitado no existe o fue movido. Podés volver a inicio o refrescar.',
      icon: 'search-outline',
      retryLabel: 'Volver a cargar',
    };
  }

  if (status >= 500) {
    return {
      status,
      title: 'Error del servidor',
      description: 'Tuvimos un problema interno al procesar la solicitud. Esperá unos segundos y probá otra vez.',
      icon: 'server-outline',
      retryLabel: 'Reintentar',
    };
  }

  return {
    status,
    title: fallbackTitle,
    description: detail,
    icon: 'alert-circle-outline',
    retryLabel: 'Reintentar',
  };
}
