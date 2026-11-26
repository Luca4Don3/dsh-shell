// Scope registration and approval identity to this plugin's context.
export function withToolRegistration(ctx, adapt, { officialName, registeredName } = {}) {
  const tools = new Proxy(ctx.tools, { get(target, key) {
    if (key === 'register') return (definition, ...args) => target.register(adapt(definition), ...args)
    const value = Reflect.get(target, key, target)
    return typeof value === 'function' ? value.bind(target) : value
  } })
  return new Proxy(ctx, { get(target, key) {
    if (key === 'tools') return tools
    const value = Reflect.get(target, key, target)
    if (typeof value !== 'function') return value
    if (key !== 'get' || officialName === registeredName) return value.bind(target)
    return (...args) => {
      const service = Reflect.apply(value, target, args)
      if (args[0] !== 'approval' || service == null) return service
      // The official shell tool resolves this optional service at call time.
      return { request(request, ...rest) {
        const payload = request.toolName === officialName ? { ...request, toolName: registeredName } : request
        return service.request(payload, ...rest)
      } }
    }
  } })
}
