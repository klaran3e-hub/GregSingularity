function initializeCoreMod() {
    var ASMAPI = Java.type('net.minecraftforge.coremod.api.ASMAPI')
    var O = Java.type('org.objectweb.asm.Opcodes')
    var Instructions = Java.type('org.objectweb.asm.tree.InsnList')
    var Var = Java.type('org.objectweb.asm.tree.VarInsnNode')
    var Call = Java.type('org.objectweb.asm.tree.MethodInsnNode')
    var tag = 'Lnet/minecraft/nbt/CompoundTag;'
    return {
        restoreLegacySuit: {
            target: {type: 'METHOD', class: 'net.minecraft.world.item.ItemStack',
                methodName: ASMAPI.mapMethod('m_41712_'), methodDesc: '(' + tag + ')Lnet/minecraft/world/item/ItemStack;'},
            transformer: function(method) {
                var patch = new Instructions()
                patch.add(new Var(O.ALOAD, 0))
                patch.add(new Call(O.INVOKESTATIC, 'gtibd/addon/AstraIndustrial', 'upgradeSuitTag', '(' + tag + ')' + tag, false))
                patch.add(new Var(O.ASTORE, 0))
                method.instructions.insert(patch)
                method.maxStack = Math.max(1, method.maxStack)
                return method
            }
        }
    }
}
