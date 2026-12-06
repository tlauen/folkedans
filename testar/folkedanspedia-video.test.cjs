const {test}=require('node:test');
const assert=require('node:assert/strict');
test('Filmspelaren kjenner att YouTube og Vimeo og avviser andre vertar',async()=>{
 const {videoEmbedUrl}=await import('../folkedanspedia/video-player.mjs');
 assert.equal(videoEmbedUrl('https://youtu.be/P_bMhW-GQAs'),'https://www.youtube-nocookie.com/embed/P_bMhW-GQAs?autoplay=1');
 assert.equal(videoEmbedUrl('https://www.youtube.com/watch?v=P_bMhW-GQAs'),'https://www.youtube-nocookie.com/embed/P_bMhW-GQAs?autoplay=1');
 assert.equal(videoEmbedUrl('https://vimeo.com/123456789/abcdef'),'https://player.vimeo.com/video/123456789?autoplay=1&h=abcdef');
 assert.equal(videoEmbedUrl('https://player.vimeo.com/video/123456789?h=abcdef'),'https://player.vimeo.com/video/123456789?autoplay=1&h=abcdef');
 assert.throws(()=>videoEmbedUrl('https://youtube.com.example.org/watch?v=P_bMhW-GQAs'));
 assert.throws(()=>videoEmbedUrl('https://youtu.be/invalid'));
 assert.throws(()=>videoEmbedUrl('javascript:alert(1)'));
});
