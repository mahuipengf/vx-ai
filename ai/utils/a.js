const payload = {
  "iss": "1110884971931",   // OAuth 应用的 ID
  "aud": "api.coze.cn",   //扣子 API 的Endpoint
  "iat": Date.now(),       // JWT开始生效的时间，秒级时间戳
  "exp": Date.now() + 30 * 24 * 60 * 60 * 1000,       // JWT过期时间，秒级时间戳
  "jti": "fhjashjgkhalskj" // 随机字符串，防止重放攻击
}

console.log('1111')
console.log('编码后的 Payload', btoa(payload))
