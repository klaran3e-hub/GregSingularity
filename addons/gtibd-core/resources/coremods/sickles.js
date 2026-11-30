function initializeCoreMod() {
    var O = Java.type('org.objectweb.asm.Opcodes')
    var Insns = Java.type('org.objectweb.asm.tree.InsnList')
    var Var = Java.type('org.objectweb.asm.tree.VarInsnNode')
    var Call = Java.type('org.objectweb.asm.tree.MethodInsnNode')
    var Op = Java.type('org.objectweb.asm.tree.InsnNode')
    var Jump = Java.type('org.objectweb.asm.tree.JumpInsnNode')
    var Label = Java.type('org.objectweb.asm.tree.LabelNode')
    var Frame = Java.type('org.objectweb.asm.tree.FrameNode')
    var type = 'com.gregtechceu.gtceu.api.item.tool.GTHoeItem'
    var helper = 'gtibd/addon/SickleWork'
    var stack = 'Lnet/minecraft/world/item/ItemStack;'
    var breaking = '(' + stack + 'Lnet/minecraft/core/BlockPos;Lnet/minecraft/world/entity/player/Player;)Z'

    return {
        plantSwing: {
            target: {type: 'METHOD', class: type, methodName: 'onBlockStartBreak', methodDesc: breaking},
            transformer: function(method) {
                var patch = new Insns(), other = new Label()
                for (var slot = 1; slot <= 3; slot++) patch.add(new Var(O.ALOAD, slot))
                patch.add(new Call(O.INVOKESTATIC, helper, 'swing', breaking, false))
                patch.add(new Jump(O.IFEQ, other))
                patch.add(new Op(O.ICONST_0))
                patch.add(new Op(O.IRETURN))
                patch.add(other)
                patch.add(new Frame(O.F_SAME, 0, null, 0, null))
                method.instructions.insert(patch)
                method.maxStack = Math.max(3, method.maxStack)
                return method
            }
        }
    }
}
