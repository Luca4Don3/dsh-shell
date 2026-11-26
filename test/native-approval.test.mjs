import assert from 'node:assert/strict'
import { test } from 'node:test'
import { useOfficialDependencies } from './official-helpers.mjs'

const host = useOfficialDependencies()

if (host.skip) {
  test('native shell approval requires the official runtime', { skip: host.skip }, () => {})
} else {
  const [BashTool, PwshTool, PosixTool, WindowsTool] = await Promise.all([
    import('@deepseek-ai/dsh-tool-bash'), import('@deepseek-ai/dsh-tool-pwsh'),
    import('../tool-posix.mjs'), import('../tool-windows.mjs'),
  ])

  // Run the real tool and approval policy up to a recording shell boundary.
  function fixture(tool, selection) {
    let definition
    const launches = []
    const policy = Object.freeze({ mode: 'read-only', workspaceRoot: process.cwd() })
    const services = { sandboxPolicy: { resolve: () => policy } }
    const output = { text: '', truncated: false }
    const context = {
      shellSelection: { selected: selection },
      shell: {
        sandboxMode: policy.mode,
        resolve(spec) { return spec },
        execute(spec) {
          launches.push(spec)
          return { result: () => ({ exitCode: 0, signal: null, timedOut: false, aborted: false,
            timeoutMs: 1000, stdout: output, stderr: output }) }
        },
      },
      get(name) { assert.equal(this, context); return services[name] },
      inject() {},
      tools: { register(value) { definition = value } },
      systemPrompt: { section() {}, getSectionOrder() { return 0 } },
      workingDirectory: { ensure: () => policy.workspaceRoot },
      shellEnv: { collect: () => ({}) },
    }
    tool.apply(context, { enableRunInBackground: false })
    return { definition, launches, policy, services }
  }

  function recordApproval(instance, decide) {
    const requests = []
    const service = Object.freeze({
      request(value) {
        assert.equal(this, service)
        requests.push(value)
        return decide(value)
      },
    })
    instance.services.approval = service
    return requests
  }

  const command = { command: ':', description: 'Run a fixture command' }
  const escalation = { ...command, sandbox_permissions: 'workspace-write', justification: 'Verify shell approval identity.' }

  for (const [label, official, selected, selection, officialName, expectedName] of [
    ['manual POSIX', BashTool, PosixTool, { id: 'zsh', shell: 'zsh', dialect: 'zsh' }, 'bash', 'zsh'],
    ['Windows Bash', PwshTool, WindowsTool,
      { id: 'git-bash:fixture', runtime: 'git-bash', shell: 'bash', dialect: 'bash' }, 'pwsh', 'bash'],
    ...['default', 'auto'].flatMap(id => [
      [`${id} POSIX`, BashTool, PosixTool, { id, shell: 'bash', dialect: 'bash' }, 'bash', 'bash'],
      [`${id} PowerShell`, PwshTool, WindowsTool, { id, dialect: 'pwsh' }, 'pwsh', 'pwsh'],
    ]),
  ]) {
    test(`${label} uses its registered shell name for permission approval`, async () => {
      const candidate = fixture(selected, selection)
      const baseline = fixture(official, selection)
      assert.equal(candidate.definition.name, expectedName)
      const controller = new AbortController()
      const execution = { agent: { session: {} }, callId: 'native-shell-approval', signal: controller.signal }
      const rejected = { code: 'SANDBOX_ESCALATION_REJECTED' }
      const officialRequests = recordApproval(baseline, () => Promise.resolve('rejected'))
      const adaptedRequests = recordApproval(candidate, () => Promise.resolve('rejected'))
      await assert.rejects(baseline.definition.execute(escalation, execution), rejected)
      await assert.rejects(candidate.definition.execute(escalation, execution), rejected)
      assert.equal(officialRequests.length, 1)
      assert.equal(officialRequests[0].toolName, officialName)
      assert.deepEqual(adaptedRequests, [{ ...officialRequests[0], toolName: expectedName }])
      assert.equal(adaptedRequests[0].agent, execution.agent)
      assert.equal(adaptedRequests[0].signal, execution.signal)
      assert.deepEqual(candidate.launches, [])

      if (expectedName === officialName) return
      delete candidate.services.approval
      await assert.rejects(candidate.definition.execute(escalation, execution), { code: 'SANDBOX_ESCALATION_UNAVAILABLE' })
      const abort = new Error('fixture cancellation')
      recordApproval(candidate, () => {
        controller.abort(abort)
        return Promise.resolve('cancelled')
      })
      await assert.rejects(candidate.definition.execute(escalation, execution), error => error === abort)
      assert.deepEqual(candidate.launches, [])

      const approval = Promise.withResolvers()
      const grantedRequests = recordApproval(candidate, () => approval.promise)
      const live = { ...execution, signal: new AbortController().signal }
      const pending = candidate.definition.execute(escalation, live)
      assert.equal(candidate.launches.length, 0)
      approval.resolve('allowed-once')
      assert.equal((await pending).exitCode, 0)
      assert.equal((await candidate.definition.execute(command, live)).exitCode, 0)
      assert.deepEqual(grantedRequests, [{ ...adaptedRequests[0], signal: live.signal }])
      assert.deepEqual(candidate.launches.map(spec => spec.sandboxPolicy), [
        { ...candidate.policy, mode: 'workspace-write' }, candidate.policy,
      ])
    })
  }
}
