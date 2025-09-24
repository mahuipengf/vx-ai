Page({
  data: {
    filePath: '',
    fileName: '',
    fileSize: 0,
    uploadResult: ''
  },

  chooseFile: function() {
    const that = this;
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      success(res) {
        const file = res.tempFiles[0];
        that.setData({
          filePath: file.path,
          fileName: file.name,
          fileSize: file.size / 1024
        });
      }
    });
  },

  uploadFile: function() {
    const that = this;
    const { filePath, fileName } = this.data;
    if (!filePath) {
      wx.showToast({
        title: '请先选择文件',
        icon: 'none'
      });
      return;
    }
    wx.uploadFile({
      url: 'https://api.coze.cn/v1/files/upload',
      filePath: filePath,
      name: 'file',
      formData: {},
      header: {
        'Authorization': 'Bearer pat_ouK5ZpIeKlvSeeL6hE5qGDUusJ9OebTsVRqVvPJl7WQ0eRbMGgz7Xbd65gtVLQRG'
      },
      success(res) {
        that.setData({
          uploadResult: JSON.stringify(res.data)
        });
        wx.showToast({
          title: '上传成功',
          icon:'success'
        });
      },
      fail(err) {
        that.setData({
          uploadResult: JSON.stringify(err)
        });
        wx.showToast({
          title: '上传失败',
          icon: 'none'
        });
      }
    });
  }
});