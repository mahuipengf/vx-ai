// pages/chat/chat.js
import { callCozeAgent } from '../../utils/api';
import { apiAll } from '../../utils/util';
const app = getApp()
Page({

  /**
   * 页面的初始数据
   */
  data: {
    messageList: [
      // {
      //   type: 'bot',
      //   content: 'HI~你好,我是容器云小助手!',
      //   relatedQuestions: []
      // }
    ],
    currentQuestionIndex:0,
    currentQuestionList:[],
    batchSize:5,
    questionList:[
      '什么是K8s？',
      '对谐云科技观云台的了解',
      '什么是无状态部署?',
      'pod容器组的了解',
      'pod挂了,怎么办?',

      '如何创建单集群',
      '如何创建多集群?',
      '查询日志类型有哪些？',
      '单集群存储卷中的命名空间如何创建?',
      '什么是Service 服务?',

      '存储卷声明的了解?',
      '什么是Helm Chart服务?',
      '单集群保密字典多集群保密字典区别？',
      '什么是保密字典?',
      '如何生成k8s的定时任务?',

      '介绍k8s的历史?',
      'Kubernetes和Docker有什么区别？',
      '如何使用K8s进行容器编排?',
      '网络Ip池的作用?',
      '观云台的权限是怎样分配?',


    ],
    inputValue: '',
    scrollToMessage: '',
    scrollTop: 0,
    isLoading: false,
    tempImage: null,
    tempImages: [],
    uploadedImageUrl: null,
    imageLoadErrors: {},
    maxImageCount: 6,
    isResponseLoading: false,
    showTokenError: false,
    errorMessage: ''
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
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
    // console.log('options',options,TextDecoder)
    if (typeof TextDecoder !== 'undefined') {
      // 当前环境支持 TextDecoder，可以安全使用
      const decoder = new TextDecoder('utf-8');
      console.log('环境支持');
      // 进行解码操作
    } else {
      // 当前环境不支持 TextDecoder，提供备用方案或提示用户更新微信
      console.warn('当前环境不支持 TextDecoder，请更新微信客户端到最新版本。');
      // 可以考虑使用其他方式进行解码，或者提示用户更新微信

      console.warn('当前环境不支持 TextDecoder，请更新微信客户端到最新版本。');
    }
    this.scrollToBottom();
    this.getNextQuestion(); 
  },

  // 输入框内容变化
  onInput(e) {
    this.setData({
      inputValue: e.detail.value
    });
  },
  // 处理图片加载错误
  onImageError(e) {
    const index = e.currentTarget.dataset.index;
    console.error('图片加载失败，索引：', index);
    
    // 标记图片加载失败
    const imageLoadErrors = { ...this.data.imageLoadErrors };
    imageLoadErrors[index] = true;
    this.setData({ imageLoadErrors });
    
    wx.showToast({
      title: '图片加载失败',
      icon: 'none'
    });
  },

  // 处理预览图片加载错误
  onPreviewImageError(e) {
    console.error('预览图片加载失败');
    this.setData({
      tempImage: null
    });
    
    wx.showToast({
      title: '图片加载失败',
      icon: 'none'
    });
  },

  // 选择图片
  chooseImage() {
    const that = this;
    const remainCount = this.data.maxImageCount - this.data.tempImages.length;
    
    if (remainCount <= 0) {
      wx.showToast({
        title: '最多选择6张图片',
        icon: 'none'
      });
      return;
    }

    wx.chooseImage({
      count: remainCount,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success(res) {
        // 获取图片信息
        const processImagePromises = res.tempFilePaths.map(path => {
          return new Promise((resolve, reject) => {
            wx.getImageInfo({
              src: path,
              success(imageInfo) {
                resolve(path);
              },
              fail(err) {
                console.error('获取图片信息失败：', err);
                reject(err);
              }
            });
          });
        });

        Promise.all(processImagePromises)
          .then(processedImages => {
            that.setData({
              tempImages: [...that.data.tempImages, ...processedImages]
            });
          })
          .catch(err => {
            wx.showToast({
              title: '图片处理失败',
              icon: 'none'
            });
          });
      }
    });
  },

  // 删除已选择的图片
  deleteImage(e) {
    const index = e.currentTarget.dataset.index;
    const tempImages = [...this.data.tempImages];
    tempImages.splice(index, 1);
    this.setData({
      tempImages
    });
  },

  // 预览图片
  previewImage(e) {
    const src = e.currentTarget.dataset.src;
    wx.previewImage({
      current: src,
      urls: [src]
    });
  },

  // 显示token错误提示
  showTokenErrorMessage(msg) {
    this.setData({
      showTokenError: true,
      isLoading: false,
      isResponseLoading: false,
      errorMessage: msg || '您输入的令牌不正确，或者令牌已过期'  // 添加自定义错误消息
    });

    // 3秒后自动隐藏
    setTimeout(() => {
      this.setData({
        showTokenError: false,
        errorMessage: ''
      });
    }, 3000);
  },

  // 发送消息
  async sendMessage() {
    if ((!this.data.inputValue && !this.data.tempImages.length) || this.data.isLoading) {
      return;
    }

    this.setData({ 
      isLoading: true,
      isResponseLoading: true
    });
    try {
      let imageFileIds = [];
      // 如果有图片，先上传
      if (this.data.tempImages.length > 0) {
        try {
          const uploadPromises = this.data.tempImages.map(tempImage => {
            return new Promise((resolve, reject) => {
              wx.uploadFile({
                url: apiAll.UP_LOAD,
                filePath: tempImage,
                name: 'file',
                formData: {},
                header: {
                  'Authorization': 'Bearer' + ' ' + apiAll.API_KEY
                },
                success(res) {
                  const data = JSON.parse(res.data);
                  if (data.code === 0) {
                    resolve(data.data.id);
                  } else {
                    reject(new Error(data.msg || '上传失败'));
                  }
                },
                fail(err) {
                  reject(err);
                }
              });
            });
          });

          imageFileIds = await Promise.all(uploadPromises);
        } catch (error) {
          console.error('上传图片失败：', error);
          wx.showToast({
            title: '图片上传失败',
            icon: 'none'
          });
          this.setData({ isLoading: false });
          return;
        }
      }

      // 构建消息内容
      const messageContent = [];
      if (this.data.inputValue) {
        messageContent.push({
          type: 'text',
          text: this.data.inputValue.trim()
        });
      }
      imageFileIds.forEach(fileId => {
        messageContent.push({
          type: 'file',
          file_id: fileId
        });
      });

      // 添加用户消息到列表
      const userMessage = {
        type: 'user',
        content: this.data.inputValue || '',
        images: this.data.tempImages.length > 1 ? this.data.tempImages : null,
        image: this.data.tempImages.length === 1 ? this.data.tempImages[0] : null
      };

      this.setData({
        messageList: [...this.data.messageList, userMessage],
        inputValue: '',
        tempImages: [],
        uploadedImageUrl: null
      }, () => {
        this.scrollToBottom();
      });

      // 创建机器人响应占位
      const botResponseIndex = this.data.messageList.length;
      const botResponse = {
        type: 'bot',
        content: '',
        relatedQuestions: []
      };

      this.setData({
        messageList: [...this.data.messageList, botResponse]
      });
      try {
        // 调用 Coze API 并处理流式响应
        const response = await callCozeAgent(JSON.stringify(messageContent), (update) => {
          if (update.type === 'error') {
            // 处理各种错误情况
            switch(update.code) {
              case 4100:
                this.showTokenErrorMessage('您输入的令牌不正确，或者令牌已过期');
                break;
              case 4101:
                this.showTokenErrorMessage('请验证资源ID或令牌是否正确');
                break;
              default:
                this.showTokenErrorMessage('请求出错，请稍后重试');
            }
            return;
          }
          
          if (update.type === 'delta' || update.type === 'complete') {
            // 更新机器人的回复内容
            const messageList = [...this.data.messageList];
            messageList[botResponseIndex].content += update.content;
            
            this.setData({ messageList }, () => {
              // 每次内容更新时都滚动到底部
              this.scrollToBottom();
            });
          }
        });

        // 更新相关问题
        if (response.followUpQuestions && response.followUpQuestions.length > 0) {
          const messageList = [...this.data.messageList];
          console.log(messageList,'dsds')
          messageList[botResponseIndex].relatedQuestions = response.followUpQuestions;
          const a = messageList.map(item => {
              return {
                ...item,
                content: item.content
                // content: app.towxml(item.content,'markdown')
              }
            });
            console.log('a', a)
          this.setData({
            // messageList: messageList.map(item => {
            //   return {
            //     ...item, 
            //     // content: a,
            //     // content: app.towxml(item.content,'markdown')
            //     content: item.content,
            //   }
            // }
            messageList: a,
            isLoading: false,
            isResponseLoading: false
          }, () => {
            this.scrollToBottom();
          });
        } else {
          this.setData({
            isLoading: false,
            isResponseLoading: false
          });
        }
      } catch (error) {
        console.error('调用 Coze API 失败：', error);
        
        // 显示错误提示
        const messageList = [...this.data.messageList];
        messageList[botResponseIndex] = {
          type: 'bot',
          content: '抱歉，我现在无法回复，请稍后再试。',
          isError: true
        };

        this.setData({
          messageList,
          isLoading: false
        }, () => {
          this.scrollToBottom();
        });

        wx.showToast({
          title: '发送失败',
          icon: 'none',
          duration: 2000
        });
      }
    } catch (error) {
      console.error('发送消息失败：', error);
      wx.showToast({
        title: '发送失败',
        icon: 'none'
      });
    } finally {
      this.setData({ isLoading: false });
    }
  },

  // 点击相关问题
  onQuestionTap(e) {
    const { question } = e.currentTarget.dataset;
    this.setData({
      inputValue: question
    }, () => {
      this.sendMessage();
    });
  },

  // 滚动到底部
  scrollToBottom() {
    const messageLength = this.data.messageList.length;
    if (messageLength > 0) {
      const query = wx.createSelectorQuery();
      query.select('.message-list-container').boundingClientRect();
      query.select('.chat-list').boundingClientRect();
      query.exec((res) => {
        if (res[0] && res[1]) {
          const containerHeight = res[0].height;
          const scrollViewHeight = res[1].height;
          const scrollTop = containerHeight - scrollViewHeight;
          
          this.setData({
            scrollToMessage: `message-${messageLength - 1}`,
            scrollTop: scrollTop > 0 ? scrollTop : 0
          });
        }
      });
    }
  },

  // 换一批
  getNextQuestion(){
    const { currentQuestionList, currentQuestionIndex, batchSize,questionList } = this.data;
    const batch = questionList.slice(currentQuestionIndex, currentQuestionIndex + batchSize);
    this.setData({
      currentQuestionList: batch,
      currentQuestionIndex: (currentQuestionIndex + batchSize) % questionList.length // 更新索引，循环
    });
  },
  onNextButtonClick(){
    this.getNextQuestion();
  }
  
})

