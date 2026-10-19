// Keep credentials and query values out of persisted diagnostics.
export function safeErrorText(value) {
  return String(value ?? '')
    .replace(/https?:\/\/[^\s"'<>]+/g, raw => {
      try { const u = new URL(raw); return `${u.protocol}//${u.host}${u.pathname}`; }
      catch { return '[URL]'; }
    })
    .replace(/\b(key|api[_ -]?key|token|authorization|cookie|password)\s*[:=]\s*[^\s,;]+/gi, '$1=[REDACTED]')
    .slice(0, 1000);
}

const responseContexts = new WeakMap();

export function annotateResponseError(error, response, phase = 'api-response') {
  const context = responseContexts.get(response);
  if (context && !error.request) error.request = context.snapshot(phase, response.status);
  return error;
}

export async function diagnosticFetch(url, options = {}, { service, timeoutMs = 10000 } = {}) {
  const startedAt = new Date().toISOString();
  const start = performance.now();
  const target = new URL(url);
  const snapshot = (phase, status) => ({
    service, method: options.method || 'GET',
    host: target.hostname, path: target.pathname,
    phase, startedAt, elapsedMs: Math.round(performance.now() - start), timeoutMs,
    ...(status ? { status } : {}),
  });
  let response;
  try {
    response = await fetch(url, { ...options, signal: AbortSignal.timeout(timeoutMs) });
  } catch (error) {
    error.request = snapshot('connect-or-response-headers');
    throw error;
  }
  responseContexts.set(response, { snapshot });
  // Include body download/decoding failures, not only failures before headers arrive.
  for (const method of ['json', 'text']) {
    if (typeof response[method] !== 'function') continue;
    const read = response[method].bind(response);
    response[method] = async (...args) => {
      try { return await read(...args); }
      catch (error) { throw annotateResponseError(error, response, `response-body-${method}`); }
    };
  }
  return response;
}

export function buildErrorDetails(error) {
  const details = { error: safeErrorText(error.message), name: error.name };
  if (error.code != null) details.code = safeErrorText(error.code);
  if (error.status) details.status = error.status;
  if (error.apiReason) details.apiReason = safeErrorText(error.apiReason);
  if (error.request) details.request = error.request;
  if (error.cause) {
    details.cause = safeErrorText(error.cause.message || error.cause);
    if (error.cause.code) details.causeCode = safeErrorText(error.cause.code);
  }
  const causes = [];
  const seen = new Set();
  function visit(cause, depth) {
    if (!cause || seen.has(cause) || depth > 4 || causes.length >= 8) return;
    seen.add(cause);
    causes.push({ name: cause.name, message: safeErrorText(cause.message || cause),
      ...(cause.code != null ? { code: safeErrorText(cause.code) } : {}),
      ...(cause.syscall ? { syscall: safeErrorText(cause.syscall) } : {}) });
    visit(cause.cause, depth + 1);
    for (const child of cause.errors || []) visit(child, depth + 1);
  }
  visit(error.cause, 0);
  if (causes.length) details.causes = causes;
  return details;
}
