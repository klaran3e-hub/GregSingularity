function initializeCoreMod() {
    var O = Java.type('org.objectweb.asm.Opcodes')
    var Instructions = Java.type('org.objectweb.asm.tree.InsnList')
    var Call = Java.type('org.objectweb.asm.tree.MethodInsnNode')
    var Method = Java.type('org.objectweb.asm.tree.MethodNode')
    var Var = Java.type('org.objectweb.asm.tree.VarInsnNode')
    var Jump = Java.type('org.objectweb.asm.tree.JumpInsnNode')
    var Label = Java.type('org.objectweb.asm.tree.LabelNode')
    var Insn = Java.type('org.objectweb.asm.tree.InsnNode')
    var Frame = Java.type('org.objectweb.asm.tree.FrameNode')
    var hook = 'gtibd/addon/TierOneLanding'
    var args = 'Lnet/minecraft/server/level/ServerPlayer;Lnet/minecraft/server/level/ServerLevel;Lnet/minecraft/world/phys/Vec3;'
    function wrap(method, name, parameterDescriptor, count) {
        var patch = new Instructions()
        for (var i = 0; i < count; i++) patch.add(new Var(O.ALOAD, i))
        patch.add(new Call(O.INVOKESTATIC, hook, name, '(' + parameterDescriptor + ')Z', false))
        var original = new Label()
        patch.add(new Jump(O.IFEQ, original))
        patch.add(new Insn(O.RETURN))
        patch.add(original)
        patch.add(new Frame(O.F_SAME, 0, null, 0, null))
        method.instructions.insert(patch)
        method.maxStack = Math.max(method.maxStack, count)
        return method
    }
    return {
        tierOneLandingAuthority: {
            target: {type:'CLASS', name:'earth.terrarium.adastra.common.entities.vehicles.Rocket'},
            transformer: function(rocket) {
                function preventPilotControl(name, descriptor, value, instruction) {
                    var method = new Method(O.ACC_PUBLIC, name, descriptor, null, null)
                    var vanilla = new Label()
                    method.instructions.add(new Var(O.ALOAD, 0))
                    method.instructions.add(new Call(O.INVOKESTATIC, hook, 'hasServerControlledDescent',
                        '(Learth/terrarium/adastra/common/entities/vehicles/Rocket;)Z', false))
                    method.instructions.add(new Jump(O.IFEQ, vanilla))
                    method.instructions.add(new Insn(value))
                    method.instructions.add(new Insn(instruction))
                    method.instructions.add(vanilla)
                    method.instructions.add(new Frame(O.F_SAME, 0, null, 0, null))
                    method.instructions.add(new Var(O.ALOAD, 0))
                    method.instructions.add(new Call(O.INVOKESPECIAL,
                        'earth/terrarium/adastra/common/entities/vehicles/Vehicle', name, descriptor, false))
                    method.instructions.add(new Insn(instruction))
                    method.maxStack = method.maxLocals = 1
                    rocket.methods.add(method)
                }
                preventPilotControl('m_6109_', '()Z', O.ICONST_0, O.IRETURN)
                preventPilotControl('m_6688_', '()Lnet/minecraft/world/entity/LivingEntity;', O.ACONST_NULL, O.ARETURN)
                return rocket
            }
        },
        tierOneTransfer: {
            target: {type:'METHOD', class:'earth.terrarium.adastra.common.utils.ModUtils', methodName:'land', methodDesc:'('+args+')V'},
            transformer: function(method) { return wrap(method, 'land', args, 3) }
        },
        tierOneDescent: {
            target:{type:'METHOD', class:'earth.terrarium.adastra.common.entities.vehicles.Rocket', methodName:'flightTick', methodDesc:'()V'},
            transformer:function(method) { return wrap(method, 'tick', 'Learth/terrarium/adastra/common/entities/vehicles/Rocket;', 1) }
        }
    }
}
