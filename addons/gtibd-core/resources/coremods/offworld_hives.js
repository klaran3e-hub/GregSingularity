function initializeCoreMod() {
    var ASM = Java.type('net.minecraftforge.coremod.api.ASMAPI')
    var O = Java.type('org.objectweb.asm.Opcodes')
    var List = Java.type('org.objectweb.asm.tree.InsnList')
    var Op = Java.type('org.objectweb.asm.tree.InsnNode')
    var Var = Java.type('org.objectweb.asm.tree.VarInsnNode')
    var Call = Java.type('org.objectweb.asm.tree.MethodInsnNode')
    var Jump = Java.type('org.objectweb.asm.tree.JumpInsnNode')
    var Label = Java.type('org.objectweb.asm.tree.LabelNode')
    var Frame = Java.type('org.objectweb.asm.tree.FrameNode')
    var tree = 'Lnet/minecraft/world/level/levelgen/feature/treedecorators/TreeDecorator$Context;'
    function filter(target, argument, helper, type, returnsBoolean) {
        return {target: target, transformer: function(method) {
            var code = new List(), original = new Label()
            code.add(new Var(O.ALOAD, argument))
            code.add(new Call(O.INVOKESTATIC, 'gtibd/addon/FieldworkSpace', helper, '(' + type + ')Z', false))
            code.add(new Jump(O.IFEQ, original))
            if (returnsBoolean) code.add(new Op(O.ICONST_0))
            code.add(new Op(returnsBoolean ? O.IRETURN : O.RETURN))
            code.add(original)
            code.add(new Frame(O.F_SAME, 0, null, 0, null))
            method.instructions.insert(code)
            method.maxStack = Math.max(1, method.maxStack)
            return method
        }}
    }
    return {
        forestryHives: filter({type:'METHOD', class:'forestry.apiculture.hives.HiveDecorator', methodName:'tryGenHive',
            methodDesc:'(Lnet/minecraft/world/level/WorldGenLevel;Lnet/minecraft/util/RandomSource;IILforestry/api/apiculture/hives/IHive;)Z'},
            0, 'offworldHive', 'Lnet/minecraft/world/level/ServerLevelAccessor;', true),
        treeHives: filter({type:'METHOD', class:'net.minecraft.world.level.levelgen.feature.treedecorators.BeehiveDecorator',
            methodName:ASM.mapMethod('m_214187_'), methodDesc:'(' + tree + ')V'}, 1, 'offworldHiveTree', tree, false)
    }
}
