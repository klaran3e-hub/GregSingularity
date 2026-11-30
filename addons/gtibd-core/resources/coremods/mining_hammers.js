function initializeCoreMod() {
    var O = Java.type('org.objectweb.asm.Opcodes')
    var Var = Java.type('org.objectweb.asm.tree.VarInsnNode')
    var Call = Java.type('org.objectweb.asm.tree.MethodInsnNode')
    var item = 'Lnet/minecraft/world/item/ItemStack;'
    var area = 'Lcom/gregtechceu/gtceu/api/item/tool/aoe/AoESymmetrical;'
    var type = 'com.gregtechceu.gtceu.api.item.tool.ToolHelper'
    var helper = 'gtibd/addon/MiningHammers'
    function clamp(methodName) {
        return {
            target: {type: 'METHOD', class: type, methodName: methodName, methodDesc: '(' + item + ')' + area},
            transformer: function(method) {
                var nodes = method.instructions.toArray()
                var matched = false
                for (var i = 0; i < nodes.length; i++) {
                    if (nodes[i].getOpcode() !== O.ARETURN) continue
                    method.instructions.insertBefore(nodes[i], new Var(O.ALOAD, 0))
                    method.instructions.insertBefore(nodes[i], new Call(O.INVOKESTATIC, helper,
                        'area', '(' + area + item + ')' + area, false))
                    matched = true
                }
                if (!matched) throw Error('Unsupported GregTech mining hammer area')
                method.maxStack = Math.max(2, method.maxStack)
                return method
            }
        }
    }
    return {
        miningHammerLimit: clamp('getMaxAoEDefinition'),
        miningHammerPlane: clamp('getAoEDefinition'),
        miningHammerWithoutBehaviorTag: {
            target: {type: 'METHOD', class: type, methodName: 'getHarvestableBlocks',
                methodDesc: '(' + item + 'Lnet/minecraft/world/entity/player/Player;)Ljava/util/List;'},
            transformer: function(method) {
                var nodes = method.instructions.toArray()
                var signature = '(' + item + ')Z'
                for (var i = 0; i < nodes.length; i++) {
                    var node = nodes[i]
                    if (node instanceof Call && node.owner === type.replace(/\./g, '/') &&
                            node.name === 'hasBehaviorsTag' && node.desc === signature) {
                        method.instructions.set(node, new Call(O.INVOKESTATIC, helper, 'hasAreaBehavior', signature, false))
                        return method
                    }
                }
                throw Error('Unsupported GregTech mining hammer harvest routine')
            }
        }
    }
}
