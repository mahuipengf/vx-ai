import { apiAll } from './util';
/**
 * 豆包(Coze) AI Agent 流式调用实现
 * 使用说明:
 * 1. 需要在微信小程序项目配置中设置 urlCheck: false
 * 2. 需要在 project.config.json 中启用 ES6 支持
 * 3. 需要将 api.coze.cn 添加到小程序的 request 合法域名中
 */

// 1. 基础配置
let COZE_CONFIG = apiAll
console.log(COZE_CONFIG);
(function (global) {
  /**
   * 兼容TextDecoder
   */
  if (typeof global.TextDecoder !== 'function') {
      function _TextDecoder() {}
      _TextDecoder.prototype.decode = function (arrayBuffer) {
          // @ts-ignore
          return decodeURIComponent(escape(String.fromCharCode.apply(null, new Uint8Array(arrayBuffer))));
      };
      // @ts-ignore
      global.TextDecoder = _TextDecoder;
  }
})(this || window || globalThis);


// 2. 初始化解码器 (用于处理流式响应)
const decoder = new TextDecoder();

// 3. 核心API调用方法
export function callCozeAgent(message, onUpdate) {
  return new Promise((resolve, reject) => {
    // 创建请求任务
    const requestTask = wx.request({
      url: COZE_CONFIG.API_URL,
      method: 'POST',
      header: {
        'Authorization': `Bearer ${COZE_CONFIG.API_KEY}`,
        'content-type': 'application/json',
        'Accept': 'text/event-stream'
      },
      data: {
        bot_id: COZE_CONFIG.BOT_ID,
        user_id: "user_" + Date.now(), // 使用时间戳生成唯一用户ID
        stream: true,
        // additional_messages: [{
        //   role: "user",
        //   content: message,
        //   content_type: "text",
        //   // text
        //   // object_string   
        // }]
        additional_messages:[{
          "role": "user",
          content: message,
          "content_type": "object_string"
        }],
      },
      enableChunked: true,
      success: () => { console.log('请求发送成功') },
      fail: (error) => {
        // 检查是否是错误响应
        if (error.data) {
          const errorCode = error.data.code;
          onUpdate({
            type: 'error',
            code: errorCode,
            message: error.data.msg
          });
        }
        reject(error);
      }
    });

    // 处理流式响应
    let buffer = '';
    let followUpQuestions = [];
    let fullContent = '';

    requestTask.onChunkReceived((response) => {
      try {
        // 解码数据块
        const chunk = decoder.decode(new Uint8Array(response.data));
        
        // 检查是否包含错误信息
        try {
          const errorData = JSON.parse(chunk);
          if (errorData.code) {  // 检查是否存在错误码
            onUpdate({
              type: 'error',
              code: errorData.code,
              message: errorData.msg
            });
            return;
          }
        } catch (e) {
          // 如果不是JSON格式，继续正常处理
        }

        buffer += chunk;
        // 分割事件
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        // 处理每个事件
        for (const event of events) {
          if (!event.trim()) continue;
          const lines = event.split('\n');
          if (lines.length < 2) continue;
          const eventType = lines[0].replace('event:', '').trim();
          const dataStr = lines[1].replace('data:', '').trim();
          
          try {
            const data = JSON.parse(dataStr);            
            // 处理不同类型的事件
            switch (eventType) {
              case 'conversation.message.delta':
                // 处理增量内容
                if (data.role === 'assistant' && data.type === 'answer') {
                  console.log('data', data.conversation_id);
                  fullContent += data.content;
                  onUpdate({
                    type: 'delta',
                    content: data.content
                  });
                }
                break;
              case 'conversation.message.completed':
                // 处理完整消息
                if (data.role === 'assistant') {
                  if (data.type === 'answer') {
                    // 确保内容完整
                    if (data.content !== fullContent) {
                      const finalContent = data.content.slice(fullContent.length);
                      if (finalContent) {
                        onUpdate({
                          type: 'complete',
                          content: finalContent
                        });
                      }
                    }
                  } else if (data.type === 'follow_up') {
                    // 收集跟进问题
                    followUpQuestions.push(data.content);
                  }
                }
                break;
              case 'done':
                // 处理对话结束
                resolve({
                  content: fullContent,
                  followUpQuestions
                });
                break;
            }
          } catch (e) {
            console.error('JSON解析失败:', e);
          }
        }
      } catch (error) {
        reject(error);
        console.log('error', error);
      }
    });
  });
} 