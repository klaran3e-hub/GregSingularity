function initializeCoreMod() {
    var Opcodes = Java.type('org.objectweb.asm.Opcodes')
    var InsnList = Java.type('org.objectweb.asm.tree.InsnList')
    var Insn = Java.type('org.objectweb.asm.tree.InsnNode')
    var VarInsn = Java.type('org.objectweb.asm.tree.VarInsnNode')
    var FieldInsn = Java.type('org.objectweb.asm.tree.FieldInsnNode')
    var MethodInsn = Java.type('org.objectweb.asm.tree.MethodInsnNode')
    var JumpInsn = Java.type('org.objectweb.asm.tree.JumpInsnNode')
    var Label = Java.type('org.objectweb.asm.tree.LabelNode')
    var LdcInsn = Java.type('org.objectweb.asm.tree.LdcInsnNode')
    var Field = Java.type('org.objectweb.asm.tree.FieldNode')
    var api = 'funwayguy/betterquesting/client/gui/events/PEventBroadcaster'
    var consumer = 'Ljava/util/function/Consumer;'
    var listener = 'gregsingularity$noticeListener'

    return {
        betterQuestingNoticeRefresh: {
            target: {type: 'CLASS', name: 'funwayguy.betterquesting.client.gui.widgets.GuiNoticeFeed'},
            transformer: function(node) {
                var methods = node.methods.iterator()
                while (methods.hasNext()) {
                    var method = methods.next()
                    if (method.name !== 'initPanel' || method.desc !== '()V') continue
                    var get = null, register = null
                    for (var i = 0; i < method.instructions.size(); i++) {
                        var call = method.instructions.get(i)
                        if (!(call instanceof MethodInsn) || call.owner !== api) continue
                        if (call.name === 'get') get = call
                        if (call.name === 'register' && call.desc === '(' + consumer + 'Ljava/lang/Class;)V') {
                            register = call
                            break
                        }
                    }
                    if (get === null || register === null) return node
                    var eventType = register.getPrevious()
                    while (eventType !== null && eventType.getOpcode() < 0) eventType = eventType.getPrevious()
                    if (!(eventType instanceof LdcInsn)) return node

                    // Every refresh rebuilds the panel. Replace its existing listener instead of growing the queue.
                    node.fields.add(new Field(Opcodes.ACC_PRIVATE, listener, consumer, null, null))
                    var fresh = new Label()
                    var cleanup = new InsnList()
                    cleanup.add(new VarInsn(Opcodes.ALOAD, 0))
                    cleanup.add(new FieldInsn(Opcodes.GETFIELD, node.name, listener, consumer))
                    cleanup.add(new JumpInsn(Opcodes.IFNULL, fresh))
                    cleanup.add(new MethodInsn(Opcodes.INVOKESTATIC, api, 'get', '()L' + api + ';', false))
                    cleanup.add(new VarInsn(Opcodes.ALOAD, 0))
                    cleanup.add(new FieldInsn(Opcodes.GETFIELD, node.name, listener, consumer))
                    cleanup.add(new MethodInsn(Opcodes.INVOKEVIRTUAL, api, 'unregister', '(' + consumer + ')V', false))
                    cleanup.add(fresh)
                    method.instructions.insertBefore(get, cleanup)

                    var remember = new InsnList()
                    remember.add(new Insn(Opcodes.DUP))
                    remember.add(new VarInsn(Opcodes.ALOAD, 0))
                    remember.add(new Insn(Opcodes.SWAP))
                    remember.add(new FieldInsn(Opcodes.PUTFIELD, node.name, listener, consumer))
                    method.instructions.insertBefore(eventType, remember)
                    break
                }
                return node
            }
        }
    }
}
