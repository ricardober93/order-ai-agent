## ADDED Requirements

### Requirement: Product images are uploaded through a media service
The system MUST support uploading a product image through a media service that returns a usable URL for the stored asset.

#### Scenario: Valid product image is uploaded
- **WHEN** the system receives a valid image file for a product
- **THEN** the system MUST store the image and return a public or resolvable URL

#### Scenario: Upload is associated with a product
- **WHEN** an uploaded image is accepted for a product
- **THEN** the system MUST make the URL available for assignment to that product

### Requirement: Uploaded media is validated before storage
The system MUST validate uploaded product images for allowed MIME type, extension, and size before writing them to storage.

#### Scenario: Invalid file type is uploaded
- **WHEN** a file with a disallowed MIME type or extension is submitted
- **THEN** the system MUST reject the upload and store nothing

#### Scenario: Oversized file is uploaded
- **WHEN** an uploaded file exceeds the configured maximum size
- **THEN** the system MUST reject the upload and return a validation error

### Requirement: Media storage uses an abstract provider
The system MUST write media through a storage provider abstraction so the underlying storage mechanism can change without affecting callers.

#### Scenario: Local filesystem provider is configured
- **WHEN** the application is running in the MVP environment
- **THEN** the system MUST persist media through the filesystem-based provider

#### Scenario: Storage provider fails
- **WHEN** the storage provider cannot write the file
- **THEN** the system MUST fail the upload without returning a product image URL

### Requirement: Product image replacement removes the previous asset
The system MUST support replacing an existing product image and removing the old stored file when the replacement succeeds.

#### Scenario: Product image is replaced
- **WHEN** a new image is uploaded for a product that already has one
- **THEN** the system MUST store the new image, update the product URL, and delete the previous asset

### Requirement: Product image removal clears the product reference
The system MUST support removing a product image and clearing the product's image reference.

#### Scenario: Product image is deleted
- **WHEN** a product image removal request succeeds
- **THEN** the product image URL MUST be cleared and the stored asset MUST be removed

### Requirement: Media configuration is environment driven
The system MUST read media storage configuration from environment variables so the storage path and public base URL can be configured per deployment.

#### Scenario: Configuration is present
- **WHEN** the media service starts with storage configuration defined
- **THEN** it MUST use the configured storage directory and public base URL
