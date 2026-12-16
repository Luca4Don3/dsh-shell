// Proxy a service or context while preserving method `this` binding.
export function proxyWith(target, overrides) {
  return new Proxy(target, {
    get(inner, key) {
      if (Object.hasOwn(overrides, key)) return overrides[key]
      const value = Reflect.get(inner, key, inner)
      return typeof value === 'function' ? value.bind(inner) : value
    },
  })
}

// Scope registration and approval identity to this plugin's context.
export function withToolRegistration(ctx, adapt, { officialName, registeredName } = {}) {
  const tools = proxyWith(ctx.tools, {
    register: (definition, ...args) => ctx.tools.register(adapt(definition), ...args),
  })
  const overrides = { tools }
  if (officialName !== registeredName && typeof ctx.get === 'function') {
    overrides.get = (...args) => {
      const service = ctx.get(...args)
      if (args[0] !== 'approval' || service == null) return service
      // The official shell tool resolves this optional service at call time.
      return { request(request, ...rest) {
        const payload = request.toolName === officialName ? { ...request, toolName: registeredName } : request
        return service.request(payload, ...rest)
      } }
    }
  }
  return proxyWith(ctx, overrides)
}
