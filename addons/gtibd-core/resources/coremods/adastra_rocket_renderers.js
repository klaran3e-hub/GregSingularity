function initializeCoreMod() {
    var ASMAPI = Java.type('net.minecraftforge.coremod.api.ASMAPI')
    var Opcodes = Java.type('org.objectweb.asm.Opcodes')
    var InsnList = Java.type('org.objectweb.asm.tree.InsnList')
    var VarInsnNode = Java.type('org.objectweb.asm.tree.VarInsnNode')
    var MethodInsnNode = Java.type('org.objectweb.asm.tree.MethodInsnNode')
    var JumpInsnNode = Java.type('org.objectweb.asm.tree.JumpInsnNode')
    var InsnNode = Java.type('org.objectweb.asm.tree.InsnNode')
    var LabelNode = Java.type('org.objectweb.asm.tree.LabelNode')
    var FrameNode = Java.type('org.objectweb.asm.tree.FrameNode')
    var context = 'Lnet/minecraft/client/renderer/entity/EntityRendererProvider$Context;'
    var rocket = 'earth.terrarium.adastra.common.entities.vehicles.Rocket'

    function replaceExhaust(methodName) {
        return {
            target: {type:'METHOD', class:rocket, methodName:methodName, methodDesc:'()V'},
            transformer: function(method) {
                var nativeCode = new LabelNode()
                var hook = new InsnList()
                hook.add(new VarInsnNode(Opcodes.ALOAD, 0))
                hook.add(new MethodInsnNode(Opcodes.INVOKESTATIC, 'gtibd/addon/Spaceport',
                    'usesSpaceport', '(L' + rocket.replace(/\./g, '/') + ';)Z', false))
                hook.add(new JumpInsnNode(Opcodes.IFEQ, nativeCode))
                hook.add(new InsnNode(Opcodes.RETURN))
                hook.add(nativeCode)
                hook.add(new FrameNode(Opcodes.F_SAME, 0, null, 0, null))
                method.instructions.insert(hook)
                method.maxStack = Math.max(method.maxStack, 1)
                return method
            }
        }
    }

    return {
        gregSingularityLaunchExhaust: replaceExhaust('spawnRocketParticles'),
        gregSingularityIdleExhaust: replaceExhaust('spawnSmokeParticles'),
        gregSingularityCarryPose: {
            target: {
                type: 'METHOD',
                class: 'net.minecraft.client.model.PlayerModel',
                methodName: ASMAPI.mapMethod('m_6973_'),
                methodDesc: '(Lnet/minecraft/world/entity/LivingEntity;FFFFF)V'
            },
            transformer: function(method) {
                var instructions = method.instructions.toArray()
                for (var i = 0; i < instructions.length; i++) {
                    if (instructions[i].getOpcode() !== Opcodes.RETURN) continue
                    var hook = new InsnList()
                    hook.add(new VarInsnNode(Opcodes.ALOAD, 0))
                    hook.add(new VarInsnNode(Opcodes.ALOAD, 1))
                    hook.add(new MethodInsnNode(Opcodes.INVOKESTATIC, 'gtibd/addon/RocketCarry',
                        'pose', '(Lnet/minecraft/client/model/PlayerModel;Lnet/minecraft/world/entity/LivingEntity;)V', false))
                    method.instructions.insertBefore(instructions[i], hook)
                }
                method.maxStack = Math.max(method.maxStack, 2)
                return method
            }
        },
        useGregSingularityRocketModels: {
            target: {
                type: 'METHOD',
                class: 'net.minecraft.client.renderer.entity.EntityRenderers',
                methodName: ASMAPI.mapMethod('m_174049_'),
                methodDesc: '(' + context + ')Ljava/util/Map;'
            },
            transformer: function(method) {
                var instructions = method.instructions.toArray()
                for (var i = 0; i < instructions.length; i++) {
                    if (instructions[i].getOpcode() !== Opcodes.ARETURN) continue
                    // Ad Astra also registers native renderers late. Swap those four entries after construction.
                    var hook = new InsnList()
                    hook.add(new VarInsnNode(Opcodes.ALOAD, 0))
                    hook.add(new MethodInsnNode(Opcodes.INVOKESTATIC, 'gtibd/addon/FieldworkSpaceClient',
                        'replaceNativeRocketRenderers', '(Ljava/util/Map;' + context + ')Ljava/util/Map;', false))
                    method.instructions.insertBefore(instructions[i], hook)
                }
                return method
            }
        }
    }
}
