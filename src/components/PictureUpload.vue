<template>
  <div class="picture-upload">
    <a-upload
      list-type="picture-card"
      :show-upload-list="false"
      :custom-request="handleUpload"
      :before-upload="beforeUpload"
    >
      <img v-if="picture?.url" :src="picture?.url" alt="avatar" />
      <div v-else>
        <loading-outlined v-if="loading"></loading-outlined>
        <plus-outlined v-else></plus-outlined>
        <div class="ant-upload-text">点击或拖拽上传图片</div>
      </div>
    </a-upload>
  </div>
</template>
<script lang="ts" setup>
import { ref } from 'vue'
import { PlusOutlined, LoadingOutlined } from '@ant-design/icons-vue'
import { message } from 'ant-design-vue'
import type { UploadProps } from 'ant-design-vue'
import { uploadPictureUsingPost } from '@/api/pictureController.ts'

interface Props {
  picture?: API.PictureVO
  /** 上传到公共图库时没有 spaceId，故为可选（与 ImageCropper / ImageOutPainting 一致） */
  spaceId?: number
  onSuccess?: (newPicture: API.PictureVO) => void
}

const props = defineProps<Props>()


/**
 * 上传图片的处理函数
 * @param file
 */
const handleUpload = async ({ file }: any) => {
  loading.value = true
  try {
    const params: API.PictureUploadRequest = props.picture ? { id: props.picture.id } : {};
    params.spaceId = props.spaceId;
    const res = await uploadPictureUsingPost(params, {}, file)
    if (res.data.code === 0 && res.data.data) {
      const data = res.data.data
      if (data?.reviewStatus === 0) {
        message.success('图片上传成功，正在等待管理员审核，审核通过后将公开展示')
      } else {
        message.success('图片上传成功')
      }
      props.onSuccess?.(res.data.data)
    } else {
      message.error('图片上传失败，' + res.data.message)
    }
  } catch (error: unknown) {
    if (error instanceof Error) {
      message.error('图片上传失败: ' + error.message)
    } else {
      message.error('图片上传失败')
    }
  } finally {
    loading.value = false
  }
}

const loading = ref<boolean>(false)


/**
 * 上传图片前的校验
 * @param file
 */
// UploadProps['fileList'] 本身是可选的（UploadFile[] | undefined），不能直接下标取元素类型
const beforeUpload = (file: NonNullable<UploadProps['fileList']>[number]) => {
  //校验图片格式
  const isJpgOrPng = file.type === 'image/jpeg' || file.type === 'image/png'
  if (!isJpgOrPng) {
    message.error('不支持上传该格式的图片，推荐 jpg 或 png!')
  }
  //校验图片大小
  // UploadFile.size 是可选的，缺失时按 0 处理（不阻断上传）
  const isLt3M = (file.size ?? 0) / 1024 / 1024 < 3
  if (!isLt3M) {
    message.error('不能上传超过 3MB 的图片!')
  }
  return isJpgOrPng && isLt3M
}
</script>

<style scoped>
.picture-upload :deep(.ant-upload){
  width: 100% !important;
  height: 100% !important;
  min-width: 152px;
  min-height: 152px;
}

/* 上传拖拽区：浅灰虚线 + 微深内底，提示文字降噪 */
.picture-upload :deep(.ant-upload.ant-upload-select) {
  background: rgba(23, 19, 15, 0.03);
  border: 1px dashed #d9d4cc;
  border-radius: var(--ds-radius-md);
  transition: background 0.2s ease, border-color 0.2s ease;
}

.picture-upload :deep(.ant-upload.ant-upload-select:hover) {
  background: rgba(139, 115, 85, 0.05);
  border-color: var(--ds-accent);
}

.picture-upload :deep(.ant-upload-select-picture-card .anticon-plus) {
  font-size: 30px;
  color: #9c9590;
}

.picture-upload :deep(.ant-upload-select-picture-card .ant-upload-text) {
  margin-top: 8px;
  color: #9c9590;
  font-size: 13px;
}

.picture-upload img{
  width: 100% !important;
  height: 480px;
}

.avatar-uploader > .ant-upload {
  width: 128px;
  height: 128px;
}

</style>
