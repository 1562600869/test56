import { Head } from "$fresh/runtime.ts";
export default function Error404() {
  return (
    <>
      <Head>
        <title>404 - 页面未找到</title>
      </Head>
      <div class="error-page">
        <h1>404</h1>
        <p>页面未找到</p>
        <a href="/" class="btn">返回首页</a>
      </div>
    </>
  );
}
