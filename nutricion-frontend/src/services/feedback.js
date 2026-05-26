const listeners = new Set();

export function subscribeToFeedback(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function showToast(payload) {
  const event = {
    id: String(Date.now()) + Math.random().toString(16).slice(2),
    type: payload?.type || 'info',
    title: payload?.title || '',
    message: payload?.message || '',
    duration: typeof payload?.duration === 'number' ? payload.duration : 2600,
  };
  listeners.forEach((listener) => {
    try {
      listener(event);
    } catch (_) {
      // noop
    }
  });
  return event.id;
}
