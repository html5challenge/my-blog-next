import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { updateTag } from "next/cache";

// 独立的数据读取组件（Next.js 16 要求动态数据查询需包裹在 Suspense 中）
async function PostList() {
  const posts = await prisma.post.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">全部文章 ({posts.length})</h2>
      {posts.length === 0 ? (
        <p className="text-gray-500">还没有文章，试着在上面发布第一篇吧！</p>
      ) : (
        posts.map((post) => (
          <article key={post.id} className="border p-4 rounded-lg space-y-2">
            <h3 className="text-xl font-bold">{post.title}</h3>
            <p className="text-sm text-gray-400">
              {new Date(post.createdAt).toLocaleString("zh-CN")}
            </p>
            <p className="whitespace-pre-wrap">{post.content}</p>
          </article>
        ))
      )}
    </section>
  );
}

export default function Home() {
  // 服务端动作：提交表单发布新文章
  async function createPost(formData: FormData) {
    "use server";
    const title = formData.get("title") as string;
    const content = formData.get("content") as string;

    if (!title || !content) return;

    await prisma.post.create({
      data: {
        title,
        content,
        published: true,
      },
    });

    // Next.js 16 推荐的即时刷新缓存方法
    updateTag("posts");
  }

  return (
    <main className="max-w-2xl mx-auto p-6 space-y-8">
      <h1 className="text-3xl font-bold">我的个人博客</h1>

      {/* 发布新文章表单 */}
      <form action={createPost} className="space-y-4 border p-4 rounded-lg">
        <h2 className="text-lg font-semibold">写新文章</h2>
        <input
          name="title"
          placeholder="输入文章标题..."
          required
          className="w-full border p-2 rounded text-black bg-white"
        />
        <textarea
          name="content"
          placeholder="输入文章正文..."
          rows={4}
          required
          className="w-full border p-2 rounded text-black bg-white"
        />
        <button
          type="submit"
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          发布文章
        </button>
      </form>

      {/* 使用 Suspense 包裹动态文章列表，保证页面静态外壳秒开 */}
      <Suspense fallback={<p className="text-gray-500">正在加载文章...</p>}>
        <PostList />
      </Suspense>
    </main>
  );
}
