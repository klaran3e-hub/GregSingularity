function initializeCoreMod() {
    var O = Java.type('org.objectweb.asm.Opcodes')
    var Method = Java.type('org.objectweb.asm.tree.MethodNode')
    var Var = Java.type('org.objectweb.asm.tree.VarInsnNode')
    var Insn = Java.type('org.objectweb.asm.tree.InsnNode')
    var Field = Java.type('org.objectweb.asm.tree.FieldInsnNode')
    var Call = Java.type('org.objectweb.asm.tree.MethodInsnNode')
    var Instructions = Java.type('org.objectweb.asm.tree.InsnList')
    var Jump = Java.type('org.objectweb.asm.tree.JumpInsnNode')
    var Label = Java.type('org.objectweb.asm.tree.LabelNode')
    var Frame = Java.type('org.objectweb.asm.tree.FrameNode')
    var ASM = Java.type('net.minecraftforge.coremod.api.ASMAPI')
    var stock = 'earth/terrarium/adastra/client/screens/PlanetsScreen'
    var planet = 'earth/terrarium/adastra/api/planets/Planet'
    var planetType = 'L' + planet + ';'
    var location = 'Lnet/minecraft/resources/ResourceLocation;'
    function getter(cls, method, field, type) {
        var node = new Method(O.ACC_PUBLIC, method, '()' + type, null, null)
        node.instructions.add(new Var(O.ALOAD, 0))
        node.instructions.add(new Field(O.GETFIELD, stock, field, type))
        node.instructions.add(new Insn(O.ARETURN))
        node.maxLocals = node.maxStack = 1
        cls.methods.add(node)
    }
    return {
        navigationInstruments: {
            target: {type:'METHOD', class:'earth.terrarium.adastra.client.screens.player.OverlayScreen',
                methodName:'render', methodDesc:'(Lnet/minecraft/client/gui/GuiGraphics;F)V'},
            transformer: function(method) {
                var patch = new Instructions()
                var normal = new Label()
                patch.add(new Call(O.INVOKESTATIC, 'gtibd/addon/TierOneClient', 'suppressNativeRocketHud', '()Z', false))
                patch.add(new Jump(O.IFEQ, normal))
                patch.add(new Insn(O.RETURN))
                patch.add(normal)
                patch.add(new Frame(O.F_SAME, 0, null, 0, null))
                method.instructions.insert(patch)
                return method
            }
        },
        navigationNativeSelection: {
            target: {type:'CLASS', name:stock.replace(/\//g,'.')},
            transformer: function(cls) {
                cls.interfaces.add('gtibd/addon/SolarNavigationScreen$NativeSelection')
                getter(cls, 'gsSelectedPlanet', 'selectedPlanet', planetType)
                getter(cls, 'gsSelectedSystem', 'selectedSolarSystem', location)
                var node = new Method(O.ACC_PUBLIC, 'gsSelect', '(' + planetType + ')V', null, null)
                node.instructions.add(new Var(O.ALOAD, 0))
                node.instructions.add(new Var(O.ALOAD, 1))
                node.instructions.add(new Field(O.PUTFIELD, stock, 'selectedPlanet', planetType))
                node.instructions.add(new Var(O.ALOAD, 0))
                node.instructions.add(new Var(O.ALOAD, 1))
                node.instructions.add(new Call(O.INVOKEVIRTUAL, planet, 'solarSystem', '()' + location, false))
                node.instructions.add(new Field(O.PUTFIELD, stock, 'selectedSolarSystem', location))
                node.instructions.add(new Var(O.ALOAD, 0))
                node.instructions.add(new Insn(O.ICONST_2))
                node.instructions.add(new Field(O.PUTFIELD, stock, 'pageIndex', 'I'))
                node.instructions.add(new Var(O.ALOAD, 0))
                node.instructions.add(new Call(O.INVOKEVIRTUAL, stock, ASM.mapMethod('m_232761_'), '()V', false))
                node.instructions.add(new Insn(O.RETURN))
                node.maxLocals = node.maxStack = 2
                cls.methods.add(node)
                return cls
            }
        },
        navigationArrivalPoints: {
            target: {type:'METHOD', class:'earth.terrarium.adastra.common.entities.vehicles.Rocket',
                methodName:'openPlanetsScreen', methodDesc:'(Lnet/minecraft/server/level/ServerPlayer;)V'},
            transformer: function(method) {
                var patch = new Instructions()
                patch.add(new Var(O.ALOAD, 1))
                patch.add(new Call(O.INVOKESTATIC, 'gtibd/addon/FlightNavigation', 'flightOpen',
                    '(Lnet/minecraft/server/level/ServerPlayer;)V', false))
                method.instructions.insert(patch)
                return method
            }
        }
    }
}
