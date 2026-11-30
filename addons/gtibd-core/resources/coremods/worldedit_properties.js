function initializeCoreMod() {
    var Opcodes = Java.type('org.objectweb.asm.Opcodes')
    var MethodInsn = Java.type('org.objectweb.asm.tree.MethodInsnNode')
    var builder = 'com/google/common/cache/CacheBuilder'
    var returnsBuilder = '()L' + builder + ';'

    return {
        worldEditPropertyCache: {
            target: {
                type: 'METHOD',
                class: 'com.sk89q.worldedit.forge.internal.ForgeTransmogrifier',
                methodName: '<clinit>',
                methodDesc: '()V'
            },
            transformer: function (method) {
                var instructions = method.instructions
                for (var call = instructions.getFirst(); call !== null; call = call.getNext()) {
                    if (call.getOpcode() === Opcodes.INVOKESTATIC && call.owner === builder &&
                        call.name === 'newBuilder' && call.desc === returnsBuilder) {
                        // Weak keys compare property instances, so direction and enum adapters stay distinct.
                        instructions.insert(call, new MethodInsn(Opcodes.INVOKEVIRTUAL, builder, 'weakKeys', returnsBuilder, false))
                        break
                    }
                }
                return method
            }
        }
    }
}
