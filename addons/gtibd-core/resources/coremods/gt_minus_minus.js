function initializeCoreMod() {
    var Opcodes = Java.type('org.objectweb.asm.Opcodes')
    var Instruction = Java.type('org.objectweb.asm.tree.InsnNode')
    var integration = 'dev/arbor/gtnn/GTNNIntegration'

    return {
        gregSingularityAdAstraProgression: {
            target: {
                type: 'METHOD',
                class: integration.replace(/\//g, '.'),
                methodName: 'isAdAstraLoaded',
                methodDesc: '()Z'
            },
            transformer: function (method) {
                // GT-- uses this check for its replacement recipes, materials, and planetary veins.
                var instructions = method.instructions
                for (var call = instructions.getFirst(); call !== null; call = call.getNext()) {
                    if (call.getOpcode() === Opcodes.INVOKESPECIAL && call.owner === integration &&
                        call.name === 'isLoaded' && call.desc === '(Ljava/lang/String;)Z') {
                        instructions.insertBefore(call, new Instruction(Opcodes.POP2))
                        instructions.set(call, new Instruction(Opcodes.ICONST_0))
                        break
                    }
                }
                return method
            }
        }
    }
}
