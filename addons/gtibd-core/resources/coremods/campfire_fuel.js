function initializeCoreMod() {
    var ASMAPI = Java.type('net.minecraftforge.coremod.api.ASMAPI')
    var O = Java.type('org.objectweb.asm.Opcodes')
    var Insns = Java.type('org.objectweb.asm.tree.InsnList')
    var Var = Java.type('org.objectweb.asm.tree.VarInsnNode')
    var Call = Java.type('org.objectweb.asm.tree.MethodInsnNode')
    var Jump = Java.type('org.objectweb.asm.tree.JumpInsnNode')
    var Label = Java.type('org.objectweb.asm.tree.LabelNode')
    var Frame = Java.type('org.objectweb.asm.tree.FrameNode')
    var Op = Java.type('org.objectweb.asm.tree.InsnNode')
    var level = 'Lnet/minecraft/world/level/Level;'
    var state = 'Lnet/minecraft/world/level/block/state/BlockState;'
    var fire = 'net/minecraft/world/level/block/entity/CampfireBlockEntity'
    var cook = '(' + level + 'Lnet/minecraft/core/BlockPos;' + state + 'L' + fire + ';)'

    return {
        burnTimer: {
            target: {type: 'METHOD', class: fire, methodName: ASMAPI.mapMethod('m_155306_'), methodDesc: cook + 'V'},
            transformer: function(method) {
                var patch = new Insns(), cookFood = new Label()
                for (var slot = 0; slot < 4; slot++) patch.add(new Var(O.ALOAD, slot))
                patch.add(new Call(O.INVOKESTATIC, 'gtibd/addon/CampfireFuel', 'tick', cook + 'Z', false))
                patch.add(new Jump(O.IFNE, cookFood))
                patch.add(new Op(O.RETURN))
                patch.add(cookFood)
                patch.add(new Frame(O.F_SAME, 0, null, 0, null))
                method.instructions.insert(patch)
                method.maxStack = Math.max(method.maxStack, 4)
                return method
            }
        },
        projectileIgnition: {
            target: {
                type: 'METHOD', class: 'net/minecraft/world/level/block/CampfireBlock',
                methodName: ASMAPI.mapMethod('m_5581_'),
                methodDesc: '(' + level + state + 'Lnet/minecraft/world/phys/BlockHitResult;Lnet/minecraft/world/entity/projectile/Projectile;)V'
            },
            transformer: function(method) {
                method.instructions.clear()
                method.tryCatchBlocks.clear()
                if (method.localVariables != null) method.localVariables.clear()
                method.instructions.add(new Op(O.RETURN))
                return method
            }
        }
    }
}
