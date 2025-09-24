
const apiAll = {
    //组织的智能体ID
    BOT_ID: "7473419223462051879", // 在Coze平台获取
    API_KEY: "pat_Xgw46flvW0tYOQSFhLaugceldKeXv67sIqxd8s406Bu1RVyoTG0JAQKEe90jhSEt", // 在Coze平台生成
    // 私人的智能体ID
    // BOT_ID: "7468575155824918591", // 在Coze平台获取
    // API_KEY: "pat_BrZSQxajEcV6NpAIrYkMteUFTqKAfkzqVTCjDx53uvALOdeEb2sl9NtiUNmKHsL9", // 在Coze平台生成
    API_URL: "https://api.coze.cn/v3/chat",
    UP_LOAD: 'https://api.coze.cn/v1/files/upload'
}

const oauth_jwt = {
  "alg": "RS256",     // 固定为RS256
  "typ": "JWT",            // 固定为 JWT
  "kid": "NULqKgv2htTt-aOdYiKYAkOumckRq7TlF-n9tt69SAw", // OAuth 应用的公钥指纹
}
const payload = {
  "iss": "1110884971931",   // OAuth 应用的 ID
  "aud": "api.coze.cn",   //扣子 API 的Endpoint
  "iat": Date.now(),       // JWT开始生效的时间，秒级时间戳
  "exp": Date.now() + 30 * 24 * 60 * 60 * 1000,       // JWT过期时间，秒级时间戳
  "jti": "fhjashjgkhalskj" // 随机字符串，防止重放攻击
}


const formatTime = date => {
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  const hour = date.getHours()
  const minute = date.getMinutes()
  const second = date.getSeconds()

  return `${[year, month, day].map(formatNumber).join('/')} ${[hour, minute, second].map(formatNumber).join(':')}`
}

const formatNumber = n => {
  n = n.toString()
  return n[1] ? n : `0${n}`
}

module.exports = {
  formatTime,
  apiAll
}
