const crypto = require('crypto');

/**
 * 微信支付工具类
 */
class WeChatPay {
  constructor(config) {
    this.appid = config.appid;
    this.mchid = config.mchid;
    this.apiKey = config.apiKey;
    this.notifyUrl = config.notifyUrl;
  }

  /**
   * 生成签名
   */
  generateSign(params) {
    const sortedKeys = Object.keys(params).sort();
    let string = sortedKeys.map(key => `${key}=${params[key]}`).join('&');
    string += `&key=${this.apiKey}`;
    return crypto.createHash('md5').update(string, 'utf8').digest('hex').toUpperCase();
  }

  /**
   * 创建统一下单
   */
  async createOrder(params) {
    const {
      openid,
      orderNo,
      totalAmount,
      body
    } = params;

    const timestamp = Math.floor(Date.now() / 1000);
    const nonceStr = this.generateNonceStr();

    const payParams = {
      appid: this.appid,
      mch_id: this.mchid,
      nonce_str: nonceStr,
      body,
      out_trade_no: orderNo,
      total_fee: Math.floor(totalAmount * 100), // 转换为分
      spbill_create_ip: '127.0.0.1',
      notify_url: this.notifyUrl,
      trade_type: 'JSAPI',
      openid
    };

    payParams.sign = this.generateSign(payParams);

    // 这里需要调用微信支付统一下单API
    // 由于需要HTTP请求，这里返回模拟数据
    // 实际项目中需要使用 axios 或其他HTTP客户端调用微信支付API
    const prepayId = 'wx_prepay_id_' + Date.now();

    // 生成小程序支付参数
    const wxPayParams = {
      timeStamp: timestamp.toString(),
      nonceStr,
      package: `prepay_id=${prepayId}`,
      signType: 'MD5'
    };

    wxPayParams.paySign = this.generateSign(wxPayParams);

    return {
      ...wxPayParams,
      prepayId
    };
  }

  /**
   * 验证支付回调签名
   */
  verifySign(params) {
    const sign = params.sign;
    delete params.sign;
    const computedSign = this.generateSign(params);
    return sign === computedSign;
  }

  /**
   * 生成随机字符串
   */
  generateNonceStr(length = 32) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }
}

module.exports = WeChatPay;
