/**
 * Background-job kinds for the one-shot bash tool.
 *
 * `dsh-tool-bash` starts background jobs with a fixed `kind: "bash"`, and the job
 * list renders `job.kind` verbatim, so jobs started for another shell still list
 * as "bash". Adopting the registry retitles those jobs with the shell that
 * actually runs them.
 */

/** Kind contributed by the one-shot bash tool (see dsh-tool-bash registry.start). */
const BASH_JOB_KIND = 'bash'

const adoptedJobKinds = Symbol('dsh-shell.adoptedJobKinds')

/**
 * Retitle background jobs started by the one-shot bash tool so their kind names
 * the shell that actually runs them. The jobs registry is a shared host service
 * every `ctx.inject(['jobs'])` consumer observes, so patching the instance method
 * covers both the direct tool and its PTC-facing binding. Adoption is reference
 * counted and the original method returns once the last adopter releases it.
 */
export function adoptJobKinds(jobs, shell) {
  let adopted = jobs[adoptedJobKinds]
  const token = { shell }
  let released = false
  const release = () => {
    if (released) return
    released = true
    const current = jobs[adoptedJobKinds]
    if (!current) return
    const index = current.tokens.indexOf(token)
    if (index >= 0) current.tokens.splice(index, 1)
    if (current.tokens.length === 0) restoreJobKinds(jobs)
  }
  if (adopted) {
    adopted.tokens.push(token)
    return release
  }
  const original = jobs.start
  if (typeof original !== 'function') return () => {}
  adopted = { tokens: [token], original }
  jobs.start = function start(spec) {
    const active = jobs[adoptedJobKinds]?.tokens.at(-1)?.shell ?? shell
    return original.call(this, spec?.kind === BASH_JOB_KIND ? { ...spec, kind: active } : spec)
  }
  jobs[adoptedJobKinds] = adopted
  return release
}

function restoreJobKinds(jobs) {
  const adopted = jobs[adoptedJobKinds]
  jobs.start = adopted.original
  delete jobs[adoptedJobKinds]
}
