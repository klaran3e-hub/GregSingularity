function initializeCoreMod() {
    var ASMAPI = Java.type('net.minecraftforge.coremod.api.ASMAPI')
    var O = Java.type('org.objectweb.asm.Opcodes')
    var Insns = Java.type('org.objectweb.asm.tree.InsnList')
    var Op = Java.type('org.objectweb.asm.tree.InsnNode')
    var Var = Java.type('org.objectweb.asm.tree.VarInsnNode')
    var Call = Java.type('org.objectweb.asm.tree.MethodInsnNode')
    var Jump = Java.type('org.objectweb.asm.tree.JumpInsnNode')
    var Label = Java.type('org.objectweb.asm.tree.LabelNode')
    var Frame = Java.type('org.objectweb.asm.tree.FrameNode')
    var event = 'net/minecraftforge/event/AttachCapabilitiesEvent'
    var state = 'Lnet/minecraft/world/level/block/state/BlockState;'

    function bind(nativeMethod, adapter) {
        return {
            target:{type:'METHOD',class:'earth.terrarium.botarium.forge.BotariumForge',methodName:nativeMethod,methodDesc:'(L'+event+';)V'},
            transformer:function(method) {
                var nodes=method.instructions
                for (var i=0;i<nodes.size();i++) {
                    var node=nodes.get(i)
                    if (!(node instanceof Call) || node.owner!==event || node.name!=='addCapability') continue
                    // The first attachment in either listener is its Forge Energy provider. Fluid providers follow it.
                    nodes.set(node,new Call(O.INVOKESTATIC,'gtibd/addon/AstraEnergy',adapter,'(L'+event+';'+node.desc.substring(1),false))
                    return method
                }
                throw Error('Unsupported Botarium energy capability registration')
            }
        }
    }

    function disableForgeNetwork(name) {
        return {
            target:{type:'METHOD',class:'earth.terrarium.adastra.common.utils.TransferUtils',methodName:name,
                methodDesc:'(Learth/terrarium/adastra/common/blockentities/base/ContainerMachineBlockEntity;'
                    +'Lnet/minecraft/core/BlockPos;JLearth/terrarium/adastra/common/blockentities/base/sideconfig/ConfigurationEntry;'
                    +'Ljava/util/function/Predicate;)V'},
            transformer:function(method) {
                var patch=new Insns(), original=new Label()
                patch.add(new Var(O.ALOAD,0))
                patch.add(new Call(O.INVOKESTATIC,'gtibd/addon/AstraEnergy','nativeAstra','(Ljava/lang/Object;)Z',false))
                patch.add(new Jump(O.IFEQ,original))
                patch.add(new Op(O.RETURN))
                patch.add(original)
                patch.add(new Frame(O.F_SAME,0,null,0,null))
                method.instructions.insert(patch)
                return method
            }
        }
    }

    return {
        astraEUBlocks:bind('attachBlockCapabilities','attachBlock'),
        astraEUItems:bind('attachItemCapabilities','attachItem'),
        astraDisableFEPull:disableForgeNetwork('pullEnergyNearby'),
        astraDisableFEPush:disableForgeNetwork('pushEnergyNearby'),
        retireAstraMachines: {
            target:{type:'METHOD',class:'earth.terrarium.adastra.common.blocks.base.BasicEntityBlock',
                methodName:ASMAPI.mapMethod('m_142354_'),methodDesc:'(Lnet/minecraft/world/level/Level;'+state+
                'Lnet/minecraft/world/level/block/entity/BlockEntityType;)Lnet/minecraft/world/level/block/entity/BlockEntityTicker;'},
            transformer:function(method) {
                var patch=new Insns(), original=new Label()
                patch.add(new Var(O.ALOAD,2))
                patch.add(new Call(O.INVOKESTATIC,'gtibd/addon/AstraIndustrial','retiredState','('+state+')Z',false))
                patch.add(new Jump(O.IFEQ,original))
                patch.add(new Op(O.ACONST_NULL))
                patch.add(new Op(O.ARETURN))
                patch.add(original)
                patch.add(new Frame(O.F_SAME,0,null,0,null))
                method.instructions.insert(patch)
                method.maxStack=Math.max(method.maxStack,1)
                return method
            }
        }
    }
}
