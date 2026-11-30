function initializeCoreMod() {
    var ASMAPI = Java.type('net.minecraftforge.coremod.api.ASMAPI')
    var O = Java.type('org.objectweb.asm.Opcodes')
    var Insns = Java.type('org.objectweb.asm.tree.InsnList')
    var Call = Java.type('org.objectweb.asm.tree.MethodInsnNode')
    var Var = Java.type('org.objectweb.asm.tree.VarInsnNode')
    var Op = Java.type('org.objectweb.asm.tree.InsnNode')
    var Jump = Java.type('org.objectweb.asm.tree.JumpInsnNode')
    var Label = Java.type('org.objectweb.asm.tree.LabelNode')
    var Frame = Java.type('org.objectweb.asm.tree.FrameNode')
    var rocket = 'earth.terrarium.adastra.common.entities.vehicles.Rocket'
    var rocketPath = rocket.replace(/\./g, '/')
    var rocketArg = 'L' + rocketPath + ';'
    var item = 'earth.terrarium.adastra.common.items.vehicles.RocketItem'
    var context = 'Lnet/minecraft/world/item/context/UseOnContext;'
    var result = 'net/minecraft/world/InteractionResult'
    var hook = 'gtibd/addon/Spaceport'

    function skipVoid(name, check, deferFuel) {
        return {
            target: {type:'METHOD', class:rocket, methodName:name, methodDesc:'()V'},
            transformer: function(method) {
                if (deferFuel) markFuelSimulation(method)
                var patch = new Insns(), original = new Label()
                patch.add(new Var(O.ALOAD, 0))
                patch.add(new Call(O.INVOKESTATIC, hook, check, '(' + rocketArg + ')Z', false))
                patch.add(new Jump(O.IFEQ, original))
                patch.add(new Op(O.RETURN))
                patch.add(original)
                patch.add(new Frame(O.F_SAME, 0, null, 0, null))
                method.instructions.insert(patch)
                method.maxStack = Math.max(1, method.maxStack)
                return method
            }
        }
    }

    // Only the supported rockets defer the debit. Keep Ad Astra's countdown, animation and sound.
    function markFuelSimulation(method) {
        var nodes = method.instructions
        for (var i = 0; i < nodes.size(); i++) {
            var invoke = nodes.get(i)
            if (!(invoke instanceof Call) || invoke.owner !== rocketPath || invoke.name !== 'consumeFuel' || invoke.desc !== '(Z)Z') continue
            var patch = new Insns()
            patch.add(new Var(O.ALOAD, 0))
            patch.add(new Call(O.INVOKESTATIC, hook, 'simulateCountdownFuel', '(Z' + rocketArg + ')Z', false))
            nodes.insertBefore(invoke, patch)
            method.maxStack = Math.max(3, method.maxStack + 1)
            return
        }
        throw Error('Unsupported Ad Astra countdown fuel debit')
    }

    return {
        spaceportDocking: {
            target: {type:'METHOD', class:rocket, methodName:ASMAPI.mapMethod('m_8119_'), methodDesc:'()V'},
            transformer: function(method) {
                var patch = new Insns()
                patch.add(new Var(O.ALOAD, 0))
                patch.add(new Call(O.INVOKESTATIC, hook, 'alignDocked', '(' + rocketArg + ')V', false))
                method.instructions.insert(patch)
                method.maxStack = Math.max(1, method.maxStack)
                return method
            }
        },
        spaceportPoweredLaunch: skipVoid('launchPadTick', 'usesSpaceport'),
        spaceportCountdown: skipVoid('initiateLaunchSequence', 'blockCountdown', true),
        spaceportIgnition: skipVoid('launch', 'blockIgnition'),
        spaceportTransferAltitude: {
            target: {type:'METHOD', class:rocket, methodName:'flightTick', methodDesc:'()V'},
            transformer: function(method) {
                var nodes = method.instructions
                for (var i = 0; i < nodes.size(); i++) {
                    var node = nodes.get(i)
                    if (node.getOpcode() !== O.GETSTATIC || node.owner !== 'earth/terrarium/adastra/common/config/AdAstraConfig'
                            || node.name !== 'atmosphereLeave' || node.desc !== 'I') continue
                    var entity = new Var(O.ALOAD, 0)
                    nodes.insert(node, entity)
                    nodes.insert(entity, new Call(O.INVOKESTATIC, hook, 'minimumTransferAltitude', '(I' + rocketArg + ')I', false))
                    method.maxStack = Math.max(4, method.maxStack)
                    return method
                }
                throw new Error('Unsupported Ad Astra transfer altitude')
            }
        },
        spaceportLaunch: {
            target: {type:'METHOD', class:rocket, methodName:'canLaunch', methodDesc:'()Z'},
            transformer: function(method) {
                var nodes = method.instructions
                for (var i = 0; i < nodes.size(); i++) {
                    var node = nodes.get(i)
                    if (!(node instanceof Call) || node.owner !== rocketPath ||
                            node.name !== 'hasEnoughFuel' || node.desc !== '()Z') continue
                    var entity = new Var(O.ALOAD, 0)
                    nodes.insert(node, entity)
                    nodes.insert(entity, new Call(O.INVOKESTATIC, hook, 'clearance', '(Z' + rocketArg + ')Z', false))
                    method.maxStack = Math.max(2, method.maxStack)
                    return method
                }
                throw new Error('Unsupported Ad Astra rocket clearance')
            }
        },
        spaceportPlaceRocket: {
            target: {type:'METHOD', class:item, methodName:ASMAPI.mapMethod('m_6225_'), methodDesc:'(' + context + ')L' + result + ';'},
            transformer: function(method) {
                var patch = new Insns(), original = new Label()
                var rocketItem = 'L' + item.replace(/\./g, '/') + ';'
                patch.add(new Var(O.ALOAD, 0))
                patch.add(new Call(O.INVOKESTATIC, hook, 'usesSpaceportItem', '(' + rocketItem + ')Z', false))
                patch.add(new Jump(O.IFEQ, original))
                patch.add(new Var(O.ALOAD, 0))
                patch.add(new Var(O.ALOAD, 1))
                patch.add(new Call(O.INVOKESTATIC, hook, 'placeRocket',
                    '(' + rocketItem + context + ')L' + result + ';', false))
                patch.add(new Op(O.ARETURN))
                patch.add(original)
                patch.add(new Frame(O.F_SAME, 0, null, 0, null))
                method.instructions.insert(patch)
                method.maxStack = Math.max(2, method.maxStack)
                return method
            }
        },
        rocketSeat: {
            target: {type:'METHOD', class:rocket, methodName:ASMAPI.mapMethod('m_6048_'), methodDesc:'()D'},
            transformer: function(method) {
                var nodes = method.instructions
                for (var i = 0; i < nodes.size(); i++) {
                    var target = nodes.get(i)
                    if (target.getOpcode() !== O.DRETURN) continue
                    nodes.insertBefore(target, new Var(O.ALOAD, 0))
                    nodes.insertBefore(target, new Call(O.INVOKESTATIC, 'gtibd/addon/TierOneLaunch',
                        'seatHeight', '(D' + rocketArg + ')D', false))
                    method.maxStack = Math.max(3, method.maxStack)
                    return method
                }
                throw new Error('Unsupported rocket riding offset')
            }
        }
    }
}
