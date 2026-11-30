function initializeCoreMod() {
    var Opcodes = Java.type('org.objectweb.asm.Opcodes')
    var MethodInsn = Java.type('org.objectweb.asm.tree.MethodInsnNode')
    var ASMAPI = Java.type('net.minecraftforge.coremod.api.ASMAPI')
    var overlay = 'net/minecraft/client/gui/screens/Overlay'
    var render = ASMAPI.mapMethod('m_88315_')
    var renderArgs = 'Lnet/minecraft/client/gui/GuiGraphics;IIF'

    return {
        syncLoadingOverlayProjection: {
            target: {
                type: 'METHOD',
                class: 'net.minecraft.client.renderer.GameRenderer',
                methodName: 'm_109093_',
                methodDesc: '(FJZ)V'
            },
            transformer: function (method) {
                for (var i = 0; i < method.instructions.size(); i++) {
                    var call = method.instructions.get(i)
                    if (call.getOpcode() !== Opcodes.INVOKEVIRTUAL || call.owner !== overlay
                        || call.name !== render || call.desc !== '(' + renderArgs + ')V') continue
                    method.instructions.set(call, new MethodInsn(Opcodes.INVOKESTATIC,
                        'gtibd/addon/LoadingOverlayLayout', 'render', '(L' + overlay + ';' + renderArgs + ')V', false))
                    return method
                }
                throw new Error('Could not find the Forge loading overlay render call')
            }
        }
    }
}
