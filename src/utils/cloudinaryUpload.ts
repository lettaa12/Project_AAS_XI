import cloudinary from '../config/cloudinary.js';

export const uploadBufferToCloudinary = (
    buffer: Buffer,
    folder = 'floria/products'
): Promise<string> => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            { folder, resource_type: 'image' },
            (error, result) => {
                if (error || !result) {
                    reject(error || new Error('Gagal mengunggah gambar ke Cloudinary'));
                    return;
                }
                resolve(result.secure_url);
            }
        );
        stream.end(buffer);
    });
};