class MessageQueueStub {
  static spy() {}

  callFunctionReturnFlushedQueue() {
    return null;
  }

  invokeCallbackAndReturnFlushedQueue() {
    return null;
  }

  flushedQueue() {
    return null;
  }

  getEventLoopRunningTime() {
    return 0;
  }

  registerCallableModule() {}

  registerLazyCallableModule() {}

  getCallableModule() {
    return null;
  }

  callNativeSyncHook() {
    return null;
  }

  processCallbacks() {}

  enqueueNativeCall() {}
}

module.exports = MessageQueueStub;
