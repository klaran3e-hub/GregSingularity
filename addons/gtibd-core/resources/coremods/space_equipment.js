function initializeCoreMod() {
    var ASMAPI = Java.type('net.minecraftforge.coremod.api.ASMAPI')
    var O = Java.type('org.objectweb.asm.Opcodes')
    var Insns = Java.type('org.objectweb.asm.tree.InsnList')
    var Var = Java.type('org.objectweb.asm.tree.VarInsnNode')
    var Op = Java.type('org.objectweb.asm.tree.InsnNode')
    var Call = Java.type('org.objectweb.asm.tree.MethodInsnNode')
    var Type = Java.type('org.objectweb.asm.tree.TypeInsnNode')
    var Jump = Java.type('org.objectweb.asm.tree.JumpInsnNode')
    var Label = Java.type('org.objectweb.asm.tree.LabelNode')
    var Frame = Java.type('org.objectweb.asm.tree.FrameNode')
    var suit = 'earth.terrarium.adastra.common.items.armor.SpaceSuitItem'
    var player = 'net/minecraft/world/entity/player/Player'
    var entity = 'Lnet/minecraft/world/entity/Entity;'
    var living = 'Lnet/minecraft/world/entity/LivingEntity;'
    var stack = 'Lnet/minecraft/world/item/ItemStack;'
    var slotType = 'Lnet/minecraft/world/entity/EquipmentSlot;'
    var tagType = 'Lnet/minecraft/tags/TagKey;'
    var held = '(' + stack + 'Lnet/minecraft/world/level/Level;' + entity + 'IZ)V'
    var hook = 'gtibd/addon/SpaceEquipment'

    function redirectPlayer(name, result, helper, opcode) {
        return {
            target:{type:'METHOD',class:suit,methodName:name,methodDesc:'('+entity+')'+result},
            transformer:function(method) {
                var next = new Label(), patch = new Insns()
                patch.add(new Var(O.ALOAD, 0))
                patch.add(new Type(O.INSTANCEOF, player))
                patch.add(new Jump(O.IFEQ, next))
                patch.add(new Var(O.ALOAD, 0))
                patch.add(new Type(O.CHECKCAST, player))
                patch.add(new Call(O.INVOKESTATIC, hook, helper, '(L'+player+';)'+result, false))
                patch.add(new Op(opcode))
                patch.add(next)
                patch.add(new Frame(O.F_SAME, 0, null, 0, null))
                method.instructions.insert(patch)
                method.maxStack = Math.max(method.maxStack, 2)
                return method
            }
        }
    }

    function previous(node) {
        do { node = node.getPrevious() } while (node != null && node.getOpcode() < 0)
        return node
    }

    function replaceArmorLookup(method) {
        var nodes = method.instructions
        for (var i = 0; i < nodes.size(); i++) {
            var node = nodes.get(i)
            if (!(node instanceof Call) || node.name !== ASMAPI.mapMethod('m_6844_')
                    || node.desc !== '(' + slotType + ')' + stack) continue
            nodes.set(node, new Call(O.INVOKESTATIC, hook, 'suitStack', '(' + living + slotType + ')' + stack, false))
            return method
        }
        throw Error('Missing space suit armor lookup in ' + method.name)
    }

    return {
        cylinderAmount: redirectPlayer('getOxygenAmount', 'J', 'oxygenAmount', O.LRETURN),
        cylinderSuffocation: redirectPlayer('hasOxygen', 'Z', 'hasOxygen', O.IRETURN),
        taggedSuitStack: {
            target:{type:'METHOD',class:suit,methodName:'hasFullSet',methodDesc:'(' + living + tagType + ')Z'},
            transformer:function(method) {
                var next = new Label(), patch = new Insns()
                patch.add(new Var(O.ALOAD, 0))
                patch.add(new Type(O.INSTANCEOF, player))
                patch.add(new Jump(O.IFEQ, next))
                patch.add(new Var(O.ALOAD, 0))
                patch.add(new Type(O.CHECKCAST, player))
                patch.add(new Var(O.ALOAD, 1))
                patch.add(new Call(O.INVOKESTATIC, hook, 'hasTaggedSet', '(L' + player + ';' + tagType + ')Z', false))
                patch.add(new Op(O.IRETURN))
                patch.add(next)
                patch.add(new Frame(O.F_SAME, 0, null, 0, null))
                method.instructions.insert(patch)
                method.maxStack = Math.max(method.maxStack, 2)
                return method
            }
        },
        jetSuitStack: {
            target:{type:'METHOD',class:'earth.terrarium.adastra.common.items.armor.JetSuitItem',
                methodName:ASMAPI.mapMethod('m_6883_'),methodDesc:held},
            transformer:replaceArmorLookup
        },
        renderSuitStack: {
            target:{type:'METHOD',class:'net.minecraft.client.renderer.entity.layers.HumanoidArmorLayer',
                methodName:ASMAPI.mapMethod('m_117118_'),
                methodDesc:'(Lcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/MultiBufferSource;'
                    + living + slotType + 'ILnet/minecraft/client/model/HumanoidModel;)V'},
            transformer:replaceArmorLookup
        },
        consumeCylinders: {
            target:{type:'METHOD',class:suit,methodName:ASMAPI.mapMethod('m_6883_'),methodDesc:held},
            transformer:function(method) {
                replaceArmorLookup(method)
                var nodes=method.instructions, matches=0
                for (var i=0;i<nodes.size();i++) {
                    var node=nodes.get(i)
                    if (!(node instanceof Call) || node.name!=='consumeOxygen' || node.desc!=='('+stack+'J)V') continue
                    nodes.insertBefore(node,new Var(O.ALOAD,3))
                    var descriptor='(L'+suit.replace(/\./g,'/')+';'+stack+'J'+entity+')V'
                    nodes.set(node,new Call(O.INVOKESTATIC,hook,'consume',descriptor,false))
                    i++
                    matches++
                }
                if (matches!==2) throw Error('Unsupported Ad Astra oxygen consumption')
                method.maxStack=Math.max(method.maxStack,5)
                return method
            }
        },
        cylinderOverlay: {
            target:{type:'METHOD',class:'earth.terrarium.adastra.client.screens.player.OverlayScreen',
                methodName:'render',methodDesc:'(Lnet/minecraft/client/gui/GuiGraphics;F)V'},
            transformer:function(method) {
                var nodes=method.instructions
                var lookup = false
                for (var i=0;i<nodes.size();i++) {
                    var armor=nodes.get(i)
                    if (!(armor instanceof Call) || armor.name!==ASMAPI.mapMethod('m_36052_')
                        || armor.desc!=='(I)'+stack) continue
                    var chestIndex=previous(armor), inventory=previous(chestIndex)
                    if (chestIndex.getOpcode()!==O.ICONST_2 || !(inventory instanceof Call)) continue
                    nodes.remove(chestIndex)
                    nodes.remove(inventory)
                    nodes.set(armor,new Call(O.INVOKESTATIC,hook,'suitChest','('+living+')'+stack,false))
                    lookup = true
                    break
                }
                if (!lookup) throw Error('Unsupported Ad Astra oxygen chest lookup')
                for (var i=0;i<nodes.size();i++) {
                    var node=nodes.get(i)
                    if (!(node instanceof Call) || node.name!=='getTankCapacity' || node.desc!=='(I)J') continue
                    var slot=previous(node), container=previous(slot), item=previous(container), chest=previous(item)
                    if (slot.getOpcode()!==O.ICONST_0 || !(container instanceof Call) || container.name!=='getFluidContainer'
                        || item.getOpcode()!==O.ALOAD || chest.getOpcode()!==O.ALOAD) continue
                    nodes.remove(chest)
                    nodes.remove(item)
                    nodes.remove(container)
                    nodes.remove(slot)
                    nodes.set(node,new Call(O.INVOKESTATIC,hook,'overlayCapacity','()J',false))
                    return method
                }
                throw Error('Unsupported Ad Astra oxygen overlay')
            }
        },
        cylinderSuitTooltip: {
            target:{type:'METHOD',class:suit,methodName:ASMAPI.mapMethod('m_7373_'),
                methodDesc:'('+stack+'Lnet/minecraft/world/level/Level;Ljava/util/List;Lnet/minecraft/world/item/TooltipFlag;)V'},
            transformer:function(method) {
                var nodes=method.instructions, list=nodes.getFirst()
                while (list.getOpcode()<0) list=list.getNext()
                if (!(list instanceof Var) || list.getOpcode()!==O.ALOAD || list.var!==3)
                    throw Error('Unsupported Ad Astra suit tooltip')
                var end=list.getNext()
                while (end!=null && (!(end instanceof Call) || end.name!=='getFluidComponent')) end=end.getNext()
                if (end==null) throw Error('Missing Ad Astra suit tank tooltip')
                while (list.getNext()!==end) nodes.remove(list.getNext())
                nodes.set(end,new Call(O.INVOKESTATIC,hook,'suitHint','()Lnet/minecraft/network/chat/Component;',false))
                return method
            }
        }
    }
}
